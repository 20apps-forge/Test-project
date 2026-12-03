/**
 * Per-Page Self Configuration: ChatsPage (`facebook-messenger`)
 *
 * - 100% JSON-serializable (no JSX, no React/DOM imports) so `src/App.Config.ts`,
 *   Cloudflare Workers (`functions/api/[[path]].ts`), and future Databases can
 *   store, merge, and hydrate this config safely without touching UI code.
 */

export interface ChatsEntryPopupConfig {
  brandTitle: string;
  message: string;
  acceptLabel: string;
  ignoreLabel: string;
  closeAriaLabel: string;
}

export interface ChatsTopNavConfig {
  searchPlaceholder: string;
  notificationsLabel: string;
}

export interface ChatsSidebarConfig {
  title: string;
  searchPlaceholder: string;
  emptyFilterMessage: string;
  resetFiltersLabel: string;
}

export interface ChatsAreaConfig {
  emptySelectionMessage: string;
  inChatSearchPlaceholder: string;
  emptyInChatSearchMessage: string;
  dismissErrorLabel: string;
}

export interface ChatsComposerConfig {
  placeholder: string;
  sendAriaLabel: string;
  likeAriaLabel: string;
}

export interface ChatsInfoPanelConfig {
  profileLabel: string;
  muteLabel: string;
  mutedLabel: string;
  searchLabel: string;
  themeAccentText: string;
  emptyMediaText: string;
  openSupportLabel: string;
}

export interface ChatsPageConfig {
  pageId: 'facebook-messenger';
  entryPopup: ChatsEntryPopupConfig;
  topNav: ChatsTopNavConfig;
  sidebar: ChatsSidebarConfig;
  chatArea: ChatsAreaConfig;
  composer: ChatsComposerConfig;
  infoPanel: ChatsInfoPanelConfig;
}

export interface PartialChatsPageConfig {
  entryPopup?: Partial<ChatsEntryPopupConfig>;
  topNav?: Partial<ChatsTopNavConfig>;
  sidebar?: Partial<ChatsSidebarConfig>;
  chatArea?: Partial<ChatsAreaConfig>;
  composer?: Partial<ChatsComposerConfig>;
  infoPanel?: Partial<ChatsInfoPanelConfig>;
}

export const CHATS_PAGE_CONFIG: ChatsPageConfig = {
  pageId: 'facebook-messenger',
  entryPopup: {
    brandTitle: 'facebook.',
    message:
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam.',
    acceptLabel: 'Accept',
    ignoreLabel: 'Ignore',
    closeAriaLabel: 'Close popup',
  },
  topNav: {
    searchPlaceholder: 'Search Facebook',
    notificationsLabel: 'Notifications, 13 unread',
  },
  sidebar: {
    title: 'Chats',
    searchPlaceholder: 'Search Messenger',
    emptyFilterMessage: 'No conversations match your filter.',
    resetFiltersLabel: 'Reset filters',
  },
  chatArea: {
    emptySelectionMessage: 'Select a conversation to view messages.',
    inChatSearchPlaceholder: 'Search in conversation',
    emptyInChatSearchMessage: 'No matching messages in this conversation.',
    dismissErrorLabel: 'Dismiss',
  },
  composer: {
    placeholder: 'Aa',
    sendAriaLabel: 'Send message',
    likeAriaLabel: 'Send a like',
  },
  infoPanel: {
    profileLabel: 'Profile',
    muteLabel: 'Mute',
    mutedLabel: 'Muted',
    searchLabel: 'Search',
    themeAccentText: 'Theme accent: Classic Blue',
    emptyMediaText: 'No shared media or links yet.',
    openSupportLabel: 'Open Support Center',
  },
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mergeTextSection<T extends { [K in keyof T]: string }>(
  base: T,
  override: unknown
): T {
  const merged = { ...base };
  if (!isPlainObject(override)) {
    return merged;
  }
  for (const key of Object.keys(base) as Array<keyof T>) {
    const raw = override[key as string];
    if (typeof raw === 'string' && raw.trim().length > 0) {
      merged[key] = raw.trim() as T[keyof T];
    }
  }
  return merged;
}

export function resolveChatsPageConfig(
  override?: PartialChatsPageConfig | null,
  base: ChatsPageConfig = CHATS_PAGE_CONFIG
): ChatsPageConfig {
  const safe: ChatsPageConfig = {
    pageId: 'facebook-messenger',
    entryPopup: { ...base.entryPopup },
    topNav: { ...base.topNav },
    sidebar: { ...base.sidebar },
    chatArea: { ...base.chatArea },
    composer: { ...base.composer },
    infoPanel: { ...base.infoPanel },
  };

  if (!isPlainObject(override)) {
    return safe;
  }

  safe.entryPopup = mergeTextSection(safe.entryPopup, override.entryPopup);
  safe.topNav = mergeTextSection(safe.topNav, override.topNav);
  safe.sidebar = mergeTextSection(safe.sidebar, override.sidebar);
  safe.chatArea = mergeTextSection(safe.chatArea, override.chatArea);
  safe.composer = mergeTextSection(safe.composer, override.composer);
  safe.infoPanel = mergeTextSection(safe.infoPanel, override.infoPanel);

  return safe;
}
