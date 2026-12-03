# Types & Interfaces Reference

Exact TypeScript types and interfaces verified directly from source modules.

---

## 1. Configuration Types (`src/App.Config.ts`)

```ts
export const APP_CONFIG_SCHEMA_VERSION = 1 as const;

export const ENTRY_PAGE_IDS = {
  chats: 'facebook-messenger',
  instagram: 'instagram-direct',
  workspace: 'workspace-control',
} as const;

export const PROVIDER_ENTRY_PAGE_IDS = [
  ENTRY_PAGE_IDS.chats,
  ENTRY_PAGE_IDS.instagram,
] as const;

export const TRG_PAGE_IDS = {
  support: 'support-center',
  windowsLight: 'windows-light-page',
} as const;

export const TRG_ROUTE_IDS = {
  supportHelp: 'support-help',
  supportPrivacy: 'support-privacy',
  supportAccount: 'support-account',
  windowsLight: 'windows-light',
} as const;

export type AppConfigView = 'chats' | 'workspace' | 'support';
export type ProviderEntryPageId = (typeof PROVIDER_ENTRY_PAGE_IDS)[number];
export type AnyEntryPageId = (typeof ENTRY_PAGE_IDS)[keyof typeof ENTRY_PAGE_IDS];
export type TrgComponentPageId = (typeof TRG_PAGE_IDS)[keyof typeof TRG_PAGE_IDS];
export type TrgRouteId = (typeof TRG_ROUTE_IDS)[keyof typeof TRG_ROUTE_IDS];
export type AppProfileMode = 'default' | 'auto' | 'builtin';
export type AppProfileScope = 'direct' | 'all';

export interface SiteConfig {
  appName: string;
  defaultChatId: number;
}

export interface RoutingConfig {
  defaultView: AppConfigView;
  activeEntryPageId: ProviderEntryPageId;
  activeTrgPageId: TrgRouteId;
  triggerTargetMap: Record<string, TrgRouteId>;
  allowUrlOverride: boolean;
  autoTrgRouting: boolean;
  autoTrgRoutingDelayMs: number;
}

export interface PopupConfig {
  enabled: boolean;
  autoShowOnEntry: boolean;
  autoShowDelayMs: number;
  continueLabel: string;
  showTargetSelector: boolean;
  showWorkspaceShortcut: boolean;
}

export interface ProfileDefaultsConfig {
  defaultMode: AppProfileMode;
  defaultScope: AppProfileScope;
  randomizeOnReload: boolean;
  apiTimeoutMs: number;
}

export interface GlobalAppConfig {
  schemaVersion: number;
  site: SiteConfig;
  routing: RoutingConfig;
  popup: PopupConfig;
  profiles: ProfileDefaultsConfig;
}

export interface PartialGlobalAppConfig {
  schemaVersion?: number;
  site?: Partial<SiteConfig>;
  routing?: Partial<Omit<RoutingConfig, 'triggerTargetMap'>> & {
    triggerTargetMap?: Record<string, TrgRouteId>;
  };
  popup?: Partial<PopupConfig>;
  profiles?: Partial<ProfileDefaultsConfig>;
}

export type AppConfigValidationResult =
  | { ok: true; patch: PartialGlobalAppConfig }
  | { ok: false; error: string };
```

---

## 2. API Engine, Multi-DB & Client Types (`src/core/apiEngine.ts`, `src/core/apiClient.ts`, `functions/api/[[path]].ts`)

```ts
// src/core/apiEngine.ts
export type ServerThreadItem = ThreadItem;

export type ApiStorageMode =
  | 'memory'
  | 'cloudflare-kv'
  | 'sqlite'
  | 'postgresql'
  | 'cloudflare-d1'
  | 'custom';

export interface ApiIncomingRequest {
  method: string;
  url: string;
  headers: Pick<Headers, 'get'>;
  text: () => Promise<string>;
}

export interface ApiEngineStateSnapshot {
  appConfig: GlobalAppConfig;
  chats: ChatItem[];
  messagesByChatId: Record<number, ThreadItem[]>;
  tasks: WorkspaceTask[];
  profileConfig: ProfileConfig;
}

export interface ApiStatePersistence {
  loadState: () => Promise<Partial<ApiEngineStateSnapshot> | null>;
  saveState: (snapshot: ApiEngineStateSnapshot) => Promise<void>;
}

export interface CreateApiEngineOptions {
  fetchRandomUsers?: (count: number) => Promise<unknown>;
  randomUserTimeoutMs?: number;
  initialAppConfig?: PartialGlobalAppConfig;
  runtimeLabel?: string;
  storageLabel?: ApiStorageMode;
  persistence?: ApiStatePersistence;
}

export interface ApiErrorBody {
  error: string;
  code: string;
}

export interface ApiEngine {
  handleRequest: (request: ApiIncomingRequest | Request) => Promise<Response>;
}

// src/core/apiClient.ts
export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code: string };

export interface ApiHealthInfo {
  ok: boolean;
  service: string;
  runtime: string;
  storageMode?: ApiStorageMode;
  timestamp: string;
}

// functions/api/[[path]].ts
export interface CloudflarePagesEnv {
  DB?: D1Database;
  DATABASE_URL?: string;
  APP_STATE_KV?: KVNamespace;
  [key: string]: unknown;
}
```

---

## 3. Core Store, Tasks & Keyboard Types (`src/core/*`)

```ts
// src/core/config.ts
export type AppView = AppConfigView;
export type TopNavTabId = 'home' | 'tv' | 'users' | 'store' | 'gaming';
export type WorkspaceTaskStatus = 'pending' | 'in_progress' | 'done';

export interface WorkspaceTask {
  id: number;
  title: string;
  linkedChatId?: number;
  status: WorkspaceTaskStatus;
  priority: 'normal' | 'high';
}

// src/core/keyboard.ts
export type EscapeResult = 'clear-search' | 'return-chats' | 'none';

// src/core/workspaceStore.ts
export interface WorkspaceState {
  activeView: AppView;
  activeTopTab: TopNavTabId;
  activeChatId: number;
  searchQuery: string;
  activeFilter: ChatFilter;
  messageDraft: string;
  chats: ChatItem[];
  threadsByChatId: Record<number, ThreadItem[]>;
  tasks: WorkspaceTask[];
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
```

`WorkspaceAction` is a 28-member discriminated union covering view/tab switches (`SET_VIEW`, `SET_TOP_TAB`), entry/target routing (`SET_ENTRY_PAGE`, `SET_TRG_PAGE`, `OPEN_ENTRY_POPUP`, `CLOSE_ENTRY_POPUP`, `CONTINUE_FROM_POPUP`), chat & message updates (`SELECT_CHAT`, `SET_MOBILE_THREAD`, `SET_SEARCH_QUERY`, `SET_FILTER`, `RESET_FILTERS`, `SET_MESSAGE_DRAFT`, `SET_CHATS`, `UPDATE_CHAT`, `SET_THREADS`, `APPEND_THREAD_ITEM`, `TOGGLE_MUTE_CHAT`), UI panels (`TOGGLE_ACCORDION`, `TOGGLE_IN_CHAT_SEARCH`, `SET_IN_CHAT_SEARCH_QUERY`, `SET_ERROR_BANNER`), workspace tasks & profiles (`SET_TASKS`, `UPDATE_TASK`, `ADD_TASK`, `CYCLE_TASK_STATUS`, `SET_PROFILE_CONFIG`), and `HANDLE_ESCAPE`.

---

## 4. Data, Profile & Asset Types (`src/data/*`, `src/globalAsset/index.ts`)

```ts
// src/data/mockChats.ts
export type ChatCategory = 'direct' | 'group' | 'community';
export type ChatFilter = 'All' | 'Unread' | 'Groups' | 'Communities';

export interface ChatItem {
  id: number;
  name: string;
  avatar: string;
  fallbackAvatar?: string;
  lastMsg: string;
  time: string;
  isMissedCall?: boolean;
  isUnread?: boolean;
  hasBlueDot?: boolean;
  isMuted?: boolean;
  isOnline?: boolean;
  subtitle?: string;
  chatCategory?: ChatCategory;
}

export interface CallHistoryItem {
  id: number;
  type: 'missed-audio' | 'missed-video' | 'audio' | 'video';
  label: string;
  time: string;
}

export interface ThreadItem {
  id: number;
  kind: 'call' | 'text';
  date: string;
  time: string;
  text: string;
  sender?: 'me' | 'them';
}

// src/data/profileGenerator.ts
export type ProfileMode = 'default' | 'auto' | 'builtin';
export type ProfileScope = 'direct' | 'all';
export type ProfileSourceUsed =
  | 'baseline-default'
  | 'randomuser-api'
  | 'builtin-local'
  | 'builtin-fallback';

export interface ProfileConfig {
  mode: ProfileMode;
  scope: ProfileScope;
  sourceUsed: ProfileSourceUsed;
  seed: number;
  updatedAt: string;
}

export interface GeneratedProfileIdentity {
  name: string;
  firstName: string;
  avatar: string;
  fallbackAvatar: string;
}

// src/globalAsset/index.ts
export type AssetScope = 'entryPages' | 'trgpages';
export type AssetMediaType = 'photos' | 'videos' | 'audio';
export type EntryAssetPageName = 'ChatsPage' | 'InstagramEntryPage' | 'WorkspacePage';
export type TrgAssetPageName = 'SupportPage' | 'windowsLight';

export interface PageAssetBundle {
  readonly scope: AssetScope;
  readonly pageName: string;
  readonly basePath: string;
  readonly photos: Record<string, string>;
  readonly videos: Record<string, string>;
  readonly audio: Record<string, string>;
}
```

---

## 5. Routing & UI Component Types (`src/runner/*`, `src/trgCore/*`, `src/components/trgpages/*`)

- **Entry & Target Routing:**
  - `EntryPageId = ProviderEntryPageId` (`'facebook-messenger' | 'instagram-direct'`)
  - `EntryPageMeta`: `{ id: EntryPageId; providerName: string; label: string; description: string }`
  - `EntryPopupFeatureConfig`: `{ enabled, title, description, continueLabel, showTargetSelector, showWorkspaceShortcut, defaultTargetPageId }`
  - `TrgPageId = TrgRouteId`
  - `TrgPageConfig`: `{ id: TrgPageId; componentPageId: TrgComponentPageId; title, subtitle, category, responseEta, topics: ReadonlyArray<{ id, heading, summary }> }`
- **`SupportPage` Popup Types:**
  - `SupportTrgPopupId = 'support-notice' | 'ticket-confirm'`
  - `SupportTrgPopupDefinition`: `{ id: SupportTrgPopupId; badge, title, description, primaryLabel, secondaryLabel }`
- **`windowsLight` Popup & Background Types:**
  - `WindowsLightTrgPopupId = 'top-banner-popup' | 'main-dialog-popup'`
  - `WindowsLightNoticeModelId = 'floating-card-notice' | 'bottom-bar-notice'`
  - `ResolvedBackground`: `{ src: string; source: 'globalAsset-builtin' | 'remote-fallback' }`
- **ErrorBoundary (`src/components/shared/ErrorBoundary.tsx`):**
  - `ErrorBoundaryProps`: `{ children: ReactNode }`
