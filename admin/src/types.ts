export interface AdminHealth {
  ok: boolean;
  service: string;
  runtime: string;
  storageMode: string;
  storageHealthy: boolean;
  timestamp: string;
}

export interface PageManifestMeta {
  title?: string;
  description?: string;
}

export interface PageManifestSummary {
  pageId: string;
  folderName?: string;
  group?: string;
  routeIds?: string[];
  meta?: PageManifestMeta;
}

export interface AdminSchema {
  manifests: Record<string, PageManifestSummary>;
  entryPageIds: string[];
  trgPageIds: string[];
  trgRouteIds: string[];
  defaultGlobalConfig: Record<string, unknown>;
  defaultPagesConfig: Record<string, unknown>;
}

export interface GlobalAppConfig {
  schemaVersion?: number;
  site?: Record<string, unknown>;
  routing?: {
    activeEntryPageId?: string;
    activeTrgPageId?: string;
    defaultView?: string;
    allowUrlOverride?: boolean;
    autoTrgRouting?: boolean;
    autoTrgRoutingDelayMs?: number;
    [key: string]: unknown;
  };
  popup?: Record<string, unknown>;
  profiles?: Record<string, unknown>;
  pages?: Record<string, Record<string, unknown>>;
  [key: string]: unknown;
}

export interface ConfigHistoryEntry {
  id: string;
  savedAt: string;
  config: GlobalAppConfig;
}

export interface ProfileConfig {
  mode: 'default' | 'auto' | 'builtin';
  scope: 'direct' | 'all';
  sourceUsed?: string;
  seed?: number;
  updatedAt?: string;
}

export interface AdminChat {
  id: number;
  name: string;
  lastMsg?: string;
  isUnread?: boolean;
  isMuted?: boolean;
  hasBlueDot?: boolean;
}

export interface AdminThreadItem {
  id: number;
  kind: string;
  sender?: string;
  text?: string;
  date?: string;
  time?: string;
}

export interface AdminTask {
  id: number;
  title: string;
  status: 'pending' | 'in_progress' | 'done';
  priority?: 'normal' | 'high';
  details?: string;
  linkedChatId?: number;
}

export type AdminSection =
  | 'overview'
  | 'global'
  | 'messaging'
  | `page:${string}`
  | 'live-data'
  | 'history'
  | 'json-inspector';

export type LiveDataTab = 'chats' | 'messages' | 'tasks';
export type PreviewViewport = 'desktop' | 'mobile';
export type AdminTheme = 'light' | 'dark';

export interface SyncedAdminSnapshot {
  health: AdminHealth;
  schema: AdminSchema;
  config: GlobalAppConfig;
  configRevision?: string;
  configHistory: ConfigHistoryEntry[];
  chats: AdminChat[];
  threadsByChatId: Record<string, AdminThreadItem[]>;
  profileConfig: ProfileConfig | null;
  tasks: AdminTask[];
}
