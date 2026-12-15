/**
 * Per-Page Self Configuration: ChatsPage (`facebook-messenger`)
 *
 * - 100% JSON-serializable (no JSX, no React/DOM imports) so `src/App.Config.ts`,
 *   Cloudflare Workers (`functions/api/[[path]].ts`), and future Databases can
 *   store, merge, and hydrate this config safely without touching UI code.
 */

export interface ChatsEntryPopupConfig {
  enabled: boolean;
  autoShowOnEntry: boolean;
  autoShowDelayMs: number;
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

export interface ChatsInfoPanelConfig {
  profileLabel: string;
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
  infoPanel: ChatsInfoPanelConfig;
}

export interface PartialChatsPageConfig {
  entryPopup?: Partial<ChatsEntryPopupConfig>;
  topNav?: Partial<ChatsTopNavConfig>;
  sidebar?: Partial<ChatsSidebarConfig>;
  chatArea?: Partial<ChatsAreaConfig>;
  infoPanel?: Partial<ChatsInfoPanelConfig>;
}

export const CHATS_PAGE_CONFIG: ChatsPageConfig = {
  pageId: 'facebook-messenger',
  entryPopup: {
    enabled: true,
    autoShowOnEntry: true,
    autoShowDelayMs: 2500,
    brandTitle: 'facebook.',
    message:
      'Welcome to Messenger Workspace. Continue to the Support Center to browse help topics, or ignore to keep chatting.',
    acceptLabel: 'Accept',
    ignoreLabel: 'Ignore',
    closeAriaLabel: 'Close popup',
  },
  topNav: {
    searchPlaceholder: 'Search Facebook',
    notificationsLabel: 'Notifications',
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
  infoPanel: {
    profileLabel: 'Profile',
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

function mergeEntryPopupSection(
  base: ChatsEntryPopupConfig,
  override: unknown
): ChatsEntryPopupConfig {
  const merged = { ...base };
  if (!isPlainObject(override)) {
    return merged;
  }
  if (typeof override.enabled === 'boolean') {
    merged.enabled = override.enabled;
  }
  if (typeof override.autoShowOnEntry === 'boolean') {
    merged.autoShowOnEntry = override.autoShowOnEntry;
  }
  if (
    typeof override.autoShowDelayMs === 'number' &&
    Number.isFinite(override.autoShowDelayMs) &&
    override.autoShowDelayMs >= 0 &&
    override.autoShowDelayMs <= 120000
  ) {
    merged.autoShowDelayMs = Math.trunc(override.autoShowDelayMs);
  }
  for (const key of [
    'brandTitle',
    'message',
    'acceptLabel',
    'ignoreLabel',
    'closeAriaLabel',
  ] as const) {
    const raw = override[key];
    if (typeof raw === 'string' && raw.trim().length > 0) {
      merged[key] = raw.trim();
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
    infoPanel: { ...base.infoPanel },
  };

  if (!isPlainObject(override)) {
    return safe;
  }

  safe.entryPopup = mergeEntryPopupSection(safe.entryPopup, override.entryPopup);
  safe.topNav = mergeTextSection(safe.topNav, override.topNav);
  safe.sidebar = mergeTextSection(safe.sidebar, override.sidebar);
  safe.chatArea = mergeTextSection(safe.chatArea, override.chatArea);
  safe.infoPanel = mergeTextSection(safe.infoPanel, override.infoPanel);

  return safe;
}
