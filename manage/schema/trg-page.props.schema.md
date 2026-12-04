# Frozen Contract — Target Page Props & Config (`group: "trg"`)

> **Source of Truth:** [`src/trgCore/TrgPageRenderer.tsx`](../../src/trgCore/TrgPageRenderer.tsx) & [`src/trgCore/trgRouting.ts`](../../src/trgCore/trgRouting.ts)

## 1. Component Export Requirement
`src/pages/trg/<folderName>/Page.tsx` **MUST** export:
1. A named component (e.g. `export function MyTrgPage(props: MyTrgPageProps)`)
2. A **default export** (`export default MyTrgPage;`) — required by `scripts/sync-pages.ts` -> `src/generated/pages.ui.gen.ts`.

## 2. Standard Target Props (`TrgPageRenderer`)
Target pages rendered via `TrgPageRenderer` (`src/trgCore/TrgPageRenderer.tsx`) receive:
```ts
export interface TrgPageCommonProps {
  activeTrgPageId: TrgPageId;
  activeChat: ChatItem | null;
  entryProviderLabel: string;
  onSelectTrgPage: (id: TrgPageId) => void;
  onSubmitTicket: (
    title: string,
    linkedChatId?: number,
    details?: string
  ) => Promise<boolean> | boolean | void;
  onBackToEntry: () => void;
  onOpenWorkspace: () => void;
  pageConfig?: Record<string, unknown>;
}
```
- Optional decision callback (used by `windowsLight`, passed as `onDecision={props.onWindowsLightDecision}` in `TrgPageRenderer.tsx` L49):
  `onDecision?: (decision: 'allow' | 'deny') => void;`

## 3. Multi-Route Mapping (`routeIds`)
- A single `trg` page package (`pageId: "support-center"`) can serve multiple `routeIds` (e.g. `["support-help", "support-privacy", "support-account"]`).
- Every string in `routeIds` must be globally unique across all `entry` and `trg` manifests and match `/^[a-zA-Z0-9][a-zA-Z0-9-]*$/`.
