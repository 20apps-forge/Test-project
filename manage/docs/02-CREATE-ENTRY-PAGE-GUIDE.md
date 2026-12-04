# `02` — A–Z Guide: Creating a New `entry` Page

Follow every step below in order to create a bug-free `entry` page.

---

## Step 1: Choose Identifiers
- **Folder Name (`PascalCase`):** e.g. `WhatsAppEntryPage` -> `src/pages/entry/WhatsAppEntryPage/`
- **`pageId` (unique kebab-case):** e.g. `"whatsapp-entry"` (must match `/^[a-z0-9][a-z0-9-]*$/i`)
- **`routeIds`:** e.g. `["whatsapp-entry"]` (must be globally unique)

## Step 2: Create `src/pages/entry/<Folder>/page.manifest.json`
Use [`manage/schema/page.manifest.schema.json`](../schema/page.manifest.schema.json):
```json
{
  "schemaVersion": 1,
  "pageId": "whatsapp-entry",
  "group": "entry",
  "folderName": "WhatsAppEntryPage",
  "routeIds": ["whatsapp-entry"],
  "meta": {
    "providerName": "WhatsApp Web",
    "title": "WhatsApp Inbox UI",
    "label": "WhatsApp Inbox UI",
    "description": "Responsive WhatsApp-style conversation workspace."
  },
  "assets": {
    "photos": {},
    "videos": {},
    "audio": {}
  },
  "config": {
    "pageId": "whatsapp-entry",
    "headerTitle": "WhatsApp"
  }
}
```

## Step 3: Create `src/pages/entry/<Folder>/Page.tsx`
- Accept props compatible with `EntryPageRendererProps` ([`entry-page.props.schema.md`](../schema/entry-page.props.schema.md)).
- **CRITICAL:** Include **both** a named export and `export default`:
```tsx
import type { EntryPageRendererProps } from '../../../runner/entryRouting';

export const WHATSAPP_ENTRY_PAGE_ID = 'whatsapp-entry' as const;

export function WhatsAppEntryPage({
  chats,
  activeChat,
  onSelectChat,
  onOpenWorkspace,
}: EntryPageRendererProps) {
  return (
    <main className="flex-1 flex flex-col bg-white p-4">
      <header className="flex items-center justify-between pb-3 border-b">
        <h1 className="text-lg font-semibold">WhatsApp Inbox</h1>
        <button type="button" onClick={onOpenWorkspace} className="text-sm text-blue-600">
          Workspace
        </button>
      </header>
      {/* Render chats & activeChat */}
    </main>
  );
}

export default WhatsAppEntryPage;
```

## Step 4: Wire Typed IDs (If Exposing as Selectable Entry Provider)
1. Add the new ID to `ENTRY_PAGE_IDS` and `PROVIDER_ENTRY_PAGE_IDS` in `src/App.Config.ts` (`ProviderEntryPageId` is derived automatically).
2. Add default page config handling to `PAGES_CONFIG` (exposed via `GLOBAL_APP_CONFIG.pages`) in `src/App.Config.ts`.
3. Ensure `src/runner/entryRouting.tsx` recognizes the page ID in `EntryPageRenderer`.

## Step 5: Sync & Verify
```bash
npm run pages:sync
npm run lint
npm test
```
