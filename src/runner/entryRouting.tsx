import { ComponentType } from 'react';
import {
  AppPagesConfig,
  ENTRY_PAGE_IDS,
  GLOBAL_APP_CONFIG,
  PopupConfig,
  ProviderEntryPageId,
} from '../App.Config';
import { ChatFilter, ChatItem, ThreadItem } from '../data/mockChats';
import { PageManifestJson } from '../core/pageManifest';
import { INSTALLED_ENTRY_MANIFESTS } from '../generated/pages.manifest.gen';
import { ENTRY_PAGE_COMPONENTS } from '../generated/pages.ui.gen';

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
  if (Object.prototype.hasOwnProperty.call(ENTRY_PAGE_REGISTRY, fallbackId)) {
    return fallbackId;
  }
  if (
    Object.prototype.hasOwnProperty.call(
      ENTRY_PAGE_REGISTRY,
      ACTIVE_ENTRY_PAGE_ID
    )
  ) {
    return ACTIVE_ENTRY_PAGE_ID;
  }
  return (ENTRY_PAGE_LIST[0]?.id ?? ACTIVE_ENTRY_PAGE_ID) as EntryPageId;
}

export function getEntryPageMeta(
  entryPageId?: string | null,
  fallbackId: EntryPageId = ACTIVE_ENTRY_PAGE_ID
): EntryPageMeta {
  const resolved = resolveEntryPageId(entryPageId, fallbackId);
  return (
    ENTRY_PAGE_REGISTRY[resolved] ??
    ENTRY_PAGE_LIST[0] ?? {
      id: resolved,
      providerName: 'Messenger',
      label: resolved,
      description: 'Messaging entry workspace.',
    }
  );
}

export function resolveEntryComponent<TComponent extends ComponentType<any>>(
  resolvedId: string,
  components: Record<string, TComponent>,
  manifests: readonly PageManifestJson[] = INSTALLED_ENTRY_MANIFESTS
): TComponent | undefined {
  const fallbackEntryId = manifests[0]?.pageId;
  return (
    components[resolvedId] ??
    (fallbackEntryId ? components[fallbackEntryId] : undefined) ??
    Object.values(components)[0]
  );
}

/**
 * Decides whether timed Entry Page popups should be suppressed.
 * Auto Target Routing runs on its own independent timer and must NEVER
 * hide or disable Entry Page popups; only wait for initial config hydration
 * so per-page popup delay and enabled flags reflect the live DB config.
 */
export function shouldSuppressEntryAutoPopup(options: {
  hasHydratedConfig: boolean;
  autoTrgRouting: boolean;
}): boolean {
  return !options.hasHydratedConfig;
}

/**
 * Decides whether the unconditional Auto Target Routing timer should be armed.
 * Runs after config hydration whenever `autoTrgRouting` is enabled on the entry view,
 * independently of Entry Page popup open/dismiss state so users cannot block routing.
 */
export function shouldScheduleAutoTargetRouting(options: {
  hasHydratedConfig: boolean;
  autoTrgRouting: boolean;
  activeView: 'chats' | 'support';
  hasAutoRouted: boolean;
}): boolean {
  return (
    options.hasHydratedConfig &&
    options.autoTrgRouting &&
    options.activeView === 'chats' &&
    !options.hasAutoRouted
  );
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
  const PageComponent = resolveEntryComponent(
    resolvedId,
    ENTRY_PAGE_COMPONENTS,
    INSTALLED_ENTRY_MANIFESTS
  );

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
