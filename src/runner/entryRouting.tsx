import {
  AppPagesConfig,
  ENTRY_PAGE_IDS,
  GLOBAL_APP_CONFIG,
  PopupConfig,
  ProviderEntryPageId,
} from '../App.Config';
import { ChatFilter, ChatItem, ThreadItem } from '../data/mockChats';
import {
  INSTALLED_ENTRY_MANIFESTS,
} from '../generated/pages.manifest.gen';
import { ENTRY_PAGE_COMPONENTS } from '../generated/pages.ui.gen';
import { CHATS_ENTRY_PAGE_ID } from '../entryPages/ChatsPage';

export type EntryPageId = ProviderEntryPageId;

export const ALL_ENTRY_PAGE_IDS = ENTRY_PAGE_IDS;

export interface EntryPageMeta {
  id: EntryPageId;
  providerName: string;
  label: string;
  description: string;
}

/**
 * Default provider entry page ID sourced from `src/App.Config.ts`.
 */
export const ACTIVE_ENTRY_PAGE_ID: EntryPageId =
  GLOBAL_APP_CONFIG.routing.activeEntryPageId;

export const ENTRY_PAGE_REGISTRY: Record<string, EntryPageMeta> =
  Object.fromEntries(
    INSTALLED_ENTRY_MANIFESTS.map((m) => [
      m.pageId,
      {
        id: m.pageId as EntryPageId,
        providerName: m.meta.providerName ?? m.meta.title,
        label: m.meta.label,
        description: m.meta.description,
      },
    ])
  );

export const ENTRY_PAGE_LIST: EntryPageMeta[] =
  Object.values(ENTRY_PAGE_REGISTRY);

export function resolveEntryPageId(
  requestedId?: string | null,
  fallbackId: EntryPageId = ACTIVE_ENTRY_PAGE_ID
): EntryPageId {
  if (
    requestedId &&
    Object.prototype.hasOwnProperty.call(ENTRY_PAGE_REGISTRY, requestedId)
  ) {
    return requestedId as EntryPageId;
  }
  return Object.prototype.hasOwnProperty.call(ENTRY_PAGE_REGISTRY, fallbackId)
    ? fallbackId
    : ACTIVE_ENTRY_PAGE_ID;
}

export function getEntryPageMeta(
  entryPageId?: string | null,
  fallbackId: EntryPageId = ACTIVE_ENTRY_PAGE_ID
): EntryPageMeta {
  return ENTRY_PAGE_REGISTRY[resolveEntryPageId(entryPageId, fallbackId)];
}

export interface EntryPageRendererProps {
  activeEntryPageId: EntryPageId;
  chats: ChatItem[];
  activeChat: ChatItem | null;
  threadItems: ThreadItem[];
  searchQuery: string;
  activeFilter: ChatFilter;
  mobileShowThread: boolean;
  openAccordions: string[];
  isInChatSearchOpen: boolean;
  inChatSearchQuery: string;
  errorBanner: string | null;
  popupConfig?: PopupConfig;
  disableAutoPopup?: boolean;
  pagesConfig?: Partial<AppPagesConfig>;
  onSelectChat: (id: number) => void;
  onBackToList: () => void;
  onSearchChange: (query: string) => void;
  onFilterChange: (filter: ChatFilter) => void;
  onResetFilters: () => void;
  onToggleAccordion: (title: string) => void;
  onToggleInChatSearch: () => void;
  onInChatSearchChange: (query: string) => void;
  onDismissError: () => void;
  onOpenEntryPopup: (sourceTrigger?: string) => void;
  onAcceptTimedEntryPopup?: () => void;
}

export function EntryPageRenderer(props: EntryPageRendererProps) {
  const resolvedId = resolveEntryPageId(props.activeEntryPageId);
  const PageComponent =
    ENTRY_PAGE_COMPONENTS[resolvedId] ??
    ENTRY_PAGE_COMPONENTS[CHATS_ENTRY_PAGE_ID] ??
    Object.values(ENTRY_PAGE_COMPONENTS)[0];

  if (!PageComponent) {
    return null;
  }

  return (
    <PageComponent
      chats={props.chats}
      activeChat={props.activeChat}
      threadItems={props.threadItems}
      searchQuery={props.searchQuery}
      activeFilter={props.activeFilter}
      mobileShowThread={props.mobileShowThread}
      openAccordions={props.openAccordions}
      isInChatSearchOpen={props.isInChatSearchOpen}
      inChatSearchQuery={props.inChatSearchQuery}
      errorBanner={props.errorBanner}
      popupConfig={props.popupConfig}
      disableAutoPopup={props.disableAutoPopup}
      pageConfig={props.pagesConfig?.[resolvedId]}
      onSelectChat={props.onSelectChat}
      onBackToList={props.onBackToList}
      onSearchChange={props.onSearchChange}
      onFilterChange={props.onFilterChange}
      onResetFilters={props.onResetFilters}
      onToggleAccordion={props.onToggleAccordion}
      onToggleInChatSearch={props.onToggleInChatSearch}
      onInChatSearchChange={props.onInChatSearchChange}
      onDismissError={props.onDismissError}
      onOpenEntryPopup={props.onOpenEntryPopup}
      onAcceptTimedEntryPopup={props.onAcceptTimedEntryPopup}
    />
  );
}
