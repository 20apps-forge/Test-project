# Frozen Contract — Entry Page Props & Config (`group: "entry"`)

> **Source of Truth:** [`src/runner/entryRouting.tsx`](../../src/runner/entryRouting.tsx)

## 1. Component Export Requirement
`src/pages/entry/<folderName>/Page.tsx` **MUST** export:
1. A named component (e.g. `export function MyEntryPage(props: MyEntryPageProps)`)
2. A **default export** (`export default MyEntryPage;`) — required by `scripts/sync-pages.ts` -> `src/generated/pages.ui.gen.ts`.

## 2. Standard Runner Props (`EntryPageRendererProps`)
When rendered through `EntryPageRenderer` (`src/runner/entryRouting.tsx`), provider entry pages receive:
```ts
export interface EntryPageRendererProps {
  activeEntryPageId: EntryPageId;
  chats: ChatItem[];
  activeChat: ChatItem | null;
  threadItems: ThreadItem[];
  searchQuery: string;
  activeFilter: ChatFilter;
  messageDraft: string;
  mobileShowThread: boolean;
  openAccordions: string[];
  isInChatSearchOpen: boolean;
  inChatSearchQuery: string;
  errorBanner: string | null;
  popupConfig?: PopupConfig;
  disableAutoPopup?: boolean;
  pagesConfig?: Record<string, unknown>;
  onSelectChat: (id: number) => void;
  onBackToList: () => void;
  onSearchChange: (query: string) => void;
  onFilterChange: (filter: ChatFilter) => void;
  onResetFilters: () => void;
  onMessageDraftChange: (draft: string) => void;
  onSendMessage: (text: string) => void;
  onSendLike: () => void;
  onToggleMute: (chatId: number) => void;
  onToggleAccordion: (title: string) => void;
  onToggleInChatSearch: () => void;
  onInChatSearchChange: (query: string) => void;
  onDismissError: () => void;
  onOpenWorkspace: () => void;
  onOpenEntryPopup?: (sourceTrigger?: string) => void;
  onAcceptTimedEntryPopup?: () => void;
}
```
*(Note: `WorkspacePage` is a special `group: "entry"` page with `pageId: "workspace-control"` filtered out of `ENTRY_PAGE_REGISTRY` in `src/runner/entryRouting.tsx` L35.)*

## 3. Config Contract (`manifest.config`)
- Must be a plain JSON object containing `"pageId": "<same-pageId>"`.
- All primitive leaves (`string`, `number`, `boolean`) and JSON arrays (`Array`) are editable via `/manage/` and validated against the default shape by `resolveConfigFromShape` and `validateConfigPatchAgainstShape` in `src/core/pageManifest.ts`.
