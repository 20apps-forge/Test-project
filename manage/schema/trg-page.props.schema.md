# Frozen Contract — Target Page Props & Config (`group: "trg"`)

> **Source of Truth:** [`src/trgCore/TrgPageRenderer.tsx`](../../src/trgCore/TrgPageRenderer.tsx) & [`src/trgCore/trgRouting.ts`](../../src/trgCore/trgRouting.ts)

## 1. Component Export Requirement
`src/pages/trg/<folderName>/Page.tsx` **MUST** export:
1. A named component (e.g. `export function MyTrgPage(props: MyTrgPageProps)`)
2. A **default export** (`export default MyTrgPage;`) — required by `scripts/sync-pages.ts` -> `src/generated/pages.ui.gen.ts`.

## 2. Standard Target Props (`TrgPageRenderer`)
Target pages rendered via `TrgPageRenderer` (`src/trgCore/TrgPageRenderer.tsx` lines `78-86`) receive:
```ts
export interface TrgPageCommonProps {
  activeTrgPageId: TrgPageId;
  activeChat: ChatItem | null;
  entryProviderLabel: string;
  popupConfig?: PopupConfig;
  pageConfig?: Record<string, unknown>;
  onSelectTrgPage: (id: TrgPageId) => void;
  onBackToEntry: () => void;
}
```
- Equivalent TypeScript derivation from [`TrgPageRenderer.tsx`](../../src/trgCore/TrgPageRenderer.tsx):
  `Omit<TrgPageRendererProps, 'fallbackTrgPageId' | 'pagesConfig' | 'errorBanner' | 'onDismissError'> & { pageConfig?: Record<string, unknown> }`
- **Renderer-only props (`TrgPageRendererProps`, `lines 9-20`):** `fallbackTrgPageId`, `pagesConfig` (resolved by `TrgPageRenderer` into `pageConfig={props.pagesConfig?.[trgConfig.componentPageId]}`), `errorBanner`, and `onDismissError` are consumed by `TrgPageRenderer` itself and not forwarded to `Page.tsx`.

## 3. Multi-Route Mapping (`routeIds`)
- A single `trg` page package (`pageId: "support-center"`) can serve multiple `routeIds` (e.g. `["support-help", "support-privacy", "support-account"]`).
- Every string in `routeIds` must be globally unique across all `entry` and `trg` manifests and match `/^[a-zA-Z0-9][a-zA-Z0-9-]*$/`.
