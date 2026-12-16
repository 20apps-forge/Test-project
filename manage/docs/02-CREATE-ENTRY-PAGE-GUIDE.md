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
- Accept props compatible with `EntryPageComponentProps` ([`entry-page.props.schema.md`](../schema/entry-page.props.schema.md)).
- **CRITICAL:** Include **both** a named export and `export default`:
```tsx
import type { EntryPageRendererProps } from '../../../runner/entryRouting';

export const WHATSAPP_ENTRY_PAGE_ID = 'whatsapp-entry' as const;

type WhatsAppEntryPageProps = Omit<
  EntryPageRendererProps,
  'activeEntryPageId' | 'pagesConfig'
> & { pageConfig?: Record<string, unknown> };

export function WhatsAppEntryPage({
  chats,
  activeChat,
  onSelectChat,
  onOpenEntryPopup,
}: WhatsAppEntryPageProps) {
  return (
    <main className="flex-1 flex flex-col bg-white p-4">
      <header className="flex items-center justify-between pb-3 border-b">
        <h1 className="text-lg font-semibold">WhatsApp Inbox</h1>
        <button
          type="button"
          onClick={() => onOpenEntryPopup('whatsapp-support')}
          className="text-sm text-blue-600"
        >
          Support
        </button>
      </header>
      {/* Render chats & activeChat */}
    </main>
  );
}

export default WhatsAppEntryPage;
```

## Step 4: Dynamic Discovery & Optional `App.Config.ts` Defaults
1. **Automatic discovery via `npm run pages:sync`:** Once synced, `ENTRY_PAGE_REGISTRY` (`src/runner/entryRouting.tsx`), `ENTRY_PAGE_COMPONENTS` (`src/generated/pages.ui.gen.ts`), `DEFAULT_PAGES_CONFIG`, `GLOBAL_APP_CONFIG.pages`, `VALID_PROVIDER_ENTRY_IDS`, and `sqlStateStore.ts` (`resolvePageGroup`) all pick up your new `entry` page automatically—no manual switch/case edit is required in `EntryPageRenderer`.
2. **Optional static defaults in `src/App.Config.ts`:** Only edit `src/App.Config.ts` if you want to make the new page the default `routing.activeEntryPageId` or expose a static TypeScript constant in `ENTRY_PAGE_IDS` / `PROVIDER_ENTRY_PAGE_IDS`.

## Step 5: Sync & Verify
```bash
npm run pages:sync
npm run lint
npm test
```
