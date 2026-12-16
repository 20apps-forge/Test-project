# Frozen Contract — Entry Page Props & Config (`group: "entry"`)

> **Source of Truth:** [`src/runner/entryRouting.tsx`](../../src/runner/entryRouting.tsx)

## 1. Component Export Requirement
`src/pages/entry/<folderName>/Page.tsx` **MUST** export:
1. A named component (e.g. `export function MyEntryPage(props: MyEntryPageProps)`)
2. A **default export** (`export default MyEntryPage;`) — required by `scripts/sync-pages.ts` -> `src/generated/pages.ui.gen.ts`.

## 2. Entry Page Props (`EntryPageComponentProps` vs `EntryPageRendererProps`)

### A. Props Passed to `Page.tsx` (`EntryPageComponentProps`, `entryRouting.tsx` lines `173-198`)
When rendered by `EntryPageRenderer`, every `src/pages/entry/<folderName>/Page.tsx` receives:
```ts
export interface EntryPageComponentProps {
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
  pageConfig?: Record<string, unknown>;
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
```
- Equivalent TypeScript derivation: `Omit<EntryPageRendererProps, 'activeEntryPageId' | 'pagesConfig'> & { pageConfig?: Record<string, unknown> }`.

### B. Wrapper Props Passed to `<EntryPageRenderer />` (`EntryPageRendererProps`, `lines 132-158`)
- `EntryPageRenderer` itself additionally receives `activeEntryPageId: EntryPageId` and `pagesConfig?: Partial<AppPagesConfig>`, which it resolves internally into `pageConfig={props.pagesConfig?.[resolvedId]}` before rendering `Page.tsx` (so `activeEntryPageId` and `pagesConfig` are **not** passed to `Page.tsx`).

## 3. Config Contract (`manifest.config`)
- Must be a plain JSON object containing `"pageId": "<same-pageId>"`.
- All primitive leaves (`string`, `number`, `boolean`) and JSON arrays (`Array`) are editable via `/manage/` (`null` leaves are preserved as `type: 'null'` `schema-locked` rows) and validated against the default shape by `resolveConfigFromShape` and `validateConfigPatchAgainstShape` in `src/core/pageManifest.ts`.
