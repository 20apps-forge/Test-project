import {
  CHAT_LIST,
  ChatFilter,
  ChatItem,
  THREAD_ITEMS_BY_CHAT_ID,
  ThreadItem,
} from '../data/mockChats';
import {
  createDefaultProfileConfig,
  ProfileConfig,
} from '../data/profileGenerator';
import {
  APP_CONFIG,
  AppView,
  TopNavTabId,
} from './config';
import { resolveEscapeAction } from './keyboard';
import {
  ACTIVE_ENTRY_PAGE_ID,
  EntryPageId,
  resolveEntryPageId,
} from '../runner/entryRouting';
import {
  ACTIVE_TRG_PAGE_ID,
  resolveTargetByTrigger,
  resolveTargetPage,
  TrgPageId,
} from '../trgCore/trgRouting';

export interface WorkspaceState {
  activeView: AppView;
  activeTopTab: TopNavTabId;
  activeChatId: number;
  searchQuery: string;
  activeFilter: ChatFilter;
  chats: ChatItem[];
  threadsByChatId: Record<number, ThreadItem[]>;
  openAccordions: string[];
  isInChatSearchOpen: boolean;
  inChatSearchQuery: string;
  mobileShowThread: boolean;
  errorBanner: string | null;
  activeEntryPageId: EntryPageId;
  activeTrgPageId: TrgPageId;
  entryPopup: {
    isOpen: boolean;
    sourceTrigger: string | null;
    targetPageId: TrgPageId;
  };
  profileConfig: ProfileConfig;
}

export type WorkspaceAction =
  | { type: 'SET_VIEW'; view: AppView }
  | { type: 'SET_TOP_TAB'; tab: TopNavTabId }
  | { type: 'SET_ENTRY_PAGE'; entryPageId: EntryPageId }
  | { type: 'SET_TRG_PAGE'; trgPageId: TrgPageId }
  | {
      type: 'OPEN_ENTRY_POPUP';
      sourceTrigger?: string;
      trgPageId?: TrgPageId;
    }
  | { type: 'CLOSE_ENTRY_POPUP' }
  | { type: 'CONTINUE_FROM_POPUP'; trgPageId?: TrgPageId }
  | { type: 'SELECT_CHAT'; chatId: number; preserveMobileView?: boolean }
  | { type: 'SET_MOBILE_THREAD'; show: boolean }
  | { type: 'SET_SEARCH_QUERY'; query: string }
  | { type: 'SET_FILTER'; filter: ChatFilter }
  | { type: 'RESET_FILTERS' }
  | { type: 'SET_CHATS'; chats: ChatItem[] }
  | { type: 'SET_THREADS'; threadsByChatId: Record<number, ThreadItem[]> }
  | { type: 'MERGE_CHAT_THREAD'; chatId: number; items: ThreadItem[] }
  | { type: 'TOGGLE_ACCORDION'; title: string }
  | { type: 'TOGGLE_IN_CHAT_SEARCH'; open?: boolean }
  | { type: 'SET_IN_CHAT_SEARCH_QUERY'; query: string }
  | { type: 'SET_ERROR_BANNER'; message: string | null }
  | { type: 'SET_PROFILE_CONFIG'; profileConfig: ProfileConfig }
  | { type: 'HANDLE_ESCAPE' };

export function createInitialWorkspaceState(): WorkspaceState {
  return {
    activeView: APP_CONFIG.defaultView,
    activeTopTab: 'home',
    activeChatId: APP_CONFIG.defaultChatId,
    searchQuery: '',
    activeFilter: 'All',
    chats: CHAT_LIST,
    threadsByChatId: THREAD_ITEMS_BY_CHAT_ID,
    openAccordions: [],
    isInChatSearchOpen: false,
    inChatSearchQuery: '',
    mobileShowThread: false,
    errorBanner: null,
    activeEntryPageId: ACTIVE_ENTRY_PAGE_ID,
    activeTrgPageId: ACTIVE_TRG_PAGE_ID,
    entryPopup: {
      isOpen: false,
      sourceTrigger: null,
      targetPageId: ACTIVE_TRG_PAGE_ID,
    },
    profileConfig: createDefaultProfileConfig(),
  };
}

export function workspaceReducer(
  state: WorkspaceState,
  action: WorkspaceAction
): WorkspaceState {
  switch (action.type) {
    case 'SET_VIEW':
      return { ...state, activeView: action.view };
    case 'SET_TOP_TAB':
      return {
        ...state,
        activeTopTab: action.tab,
        activeView: 'chats',
      };
    case 'SET_ENTRY_PAGE':
      return {
        ...state,
        activeEntryPageId: resolveEntryPageId(action.entryPageId),
      };
    case 'SET_TRG_PAGE': {
      const resolvedTrgId = resolveTargetPage(action.trgPageId).id;
      return {
        ...state,
        activeTrgPageId: resolvedTrgId,
        entryPopup: {
          ...state.entryPopup,
          targetPageId: resolvedTrgId,
        },
      };
    }
    case 'OPEN_ENTRY_POPUP': {
      const targetPageId =
        action.trgPageId ??
        (action.sourceTrigger
          ? resolveTargetByTrigger(action.sourceTrigger)
          : state.activeTrgPageId);
      return {
        ...state,
        entryPopup: {
          isOpen: true,
          sourceTrigger: action.sourceTrigger ?? null,
          targetPageId,
        },
      };
    }
    case 'CLOSE_ENTRY_POPUP':
      return {
        ...state,
        entryPopup: { ...state.entryPopup, isOpen: false },
      };
    case 'CONTINUE_FROM_POPUP': {
      const nextTargetId = resolveTargetPage(
        action.trgPageId ?? state.entryPopup.targetPageId
      ).id;
      return {
        ...state,
        activeTrgPageId: nextTargetId,
        activeView: 'support',
        entryPopup: {
          isOpen: false,
          sourceTrigger: null,
          targetPageId: nextTargetId,
        },
      };
    }
    case 'SELECT_CHAT':
      return {
        ...state,
        activeChatId: action.chatId,
        activeView: 'chats',
        mobileShowThread: action.preserveMobileView
          ? state.mobileShowThread
          : true,
        chats: action.preserveMobileView
          ? state.chats
          : state.chats.map((chat) =>
              chat.id === action.chatId && (chat.isUnread || chat.hasBlueDot)
                ? { ...chat, isUnread: false, hasBlueDot: false }
                : chat
            ),
        isInChatSearchOpen: false,
        inChatSearchQuery: '',
      };
    case 'SET_MOBILE_THREAD':
      return { ...state, mobileShowThread: action.show };
    case 'SET_SEARCH_QUERY':
      return { ...state, searchQuery: action.query };
    case 'SET_FILTER':
      return { ...state, activeFilter: action.filter };
    case 'RESET_FILTERS':
      return { ...state, searchQuery: '', activeFilter: 'All' };
    case 'SET_CHATS':
      return { ...state, chats: action.chats };
    case 'SET_THREADS':
      return { ...state, threadsByChatId: action.threadsByChatId };
    case 'MERGE_CHAT_THREAD':
      return {
        ...state,
        threadsByChatId: {
          ...state.threadsByChatId,
          [action.chatId]: action.items,
        },
      };
    case 'TOGGLE_ACCORDION': {
      const exists = state.openAccordions.includes(action.title);
      return {
        ...state,
        openAccordions: exists
          ? state.openAccordions.filter((t) => t !== action.title)
          : [...state.openAccordions, action.title],
      };
    }
    case 'TOGGLE_IN_CHAT_SEARCH': {
      const nextOpen =
        action.open !== undefined ? action.open : !state.isInChatSearchOpen;
      return {
        ...state,
        isInChatSearchOpen: nextOpen,
        inChatSearchQuery: nextOpen ? state.inChatSearchQuery : '',
      };
    }
    case 'SET_IN_CHAT_SEARCH_QUERY':
      return { ...state, inChatSearchQuery: action.query };
    case 'SET_ERROR_BANNER':
      return { ...state, errorBanner: action.message };
    case 'SET_PROFILE_CONFIG':
      return {
        ...state,
        profileConfig: action.profileConfig,
      };
    case 'HANDLE_ESCAPE': {
      if (state.entryPopup.isOpen) {
        return {
          ...state,
          entryPopup: { ...state.entryPopup, isOpen: false },
        };
      }
      if (state.isInChatSearchOpen) {
        return { ...state, isInChatSearchOpen: false, inChatSearchQuery: '' };
      }
      const result = resolveEscapeAction({
        searchQuery: state.searchQuery,
        activeView: state.activeView,
      });
      if (result === 'clear-search') {
        return { ...state, searchQuery: '' };
      }
      if (result === 'return-chats') {
        return { ...state, activeView: 'chats' };
      }
      return state;
    }
    default:
      return state;
  }
}
