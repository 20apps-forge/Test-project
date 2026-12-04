# `03` — A–Z Guide: Creating a New `trg` Page

Follow every step below in order to create a bug-free `trg` (target) page.

---

## Step 1: Choose Identifiers
- **Folder Name:** e.g. `BillingHelpPage` -> `src/pages/trg/BillingHelpPage/`
- **`pageId` (unique kebab-case):** e.g. `"billing-help"`
- **`routeIds`:** e.g. `["billing-help", "billing-refund"]` (all slugs must be globally unique across `entry` and `trg` manifests)

## Step 2: Create `src/pages/trg/<Folder>/page.manifest.json`
```json
{
  "schemaVersion": 1,
  "pageId": "billing-help",
  "group": "trg",
  "folderName": "BillingHelpPage",
  "routeIds": ["billing-help"],
  "meta": {
    "title": "Billing & Refund Support",
    "label": "Billing Support",
    "description": "Guided billing diagnostics and workspace ticket submission.",
    "category": "Billing",
    "responseEta": "Under 2 hours"
  },
  "assets": {
    "photos": {},
    "videos": {},
    "audio": {}
  },
  "config": {
    "pageId": "billing-help",
    "heading": "Billing & Refund Center",
    "submitLabel": "Submit Billing Ticket"
  }
}
```

## Step 3: Create `src/pages/trg/<Folder>/Page.tsx`
- Accept `TrgPageCommonProps` ([`trg-page.props.schema.md`](../schema/trg-page.props.schema.md)).
- **CRITICAL:** Include **export default** so `scripts/sync-pages.ts` can import it cleanly:
```tsx
import { TrgPageId } from '../../../trgCore/trgRouting';

export interface BillingHelpPageProps {
  activeTrgPageId: TrgPageId;
  entryProviderLabel: string;
  onBackToEntry: () => void;
  onOpenWorkspace: () => void;
}

export function BillingHelpPage({
  entryProviderLabel,
  onBackToEntry,
  onOpenWorkspace,
}: BillingHelpPageProps) {
  return (
    <main className="flex-1 overflow-y-auto bg-fb-bg p-6">
      <div className="max-w-3xl mx-auto bg-white rounded-xl p-6 shadow-sm">
        <h1 className="text-xl font-bold">Billing & Refund Center</h1>
        <p className="text-sm text-gray-600 mt-1">From: {entryProviderLabel}</p>
        <div className="mt-4 flex gap-3">
          <button type="button" onClick={onBackToEntry} className="px-3 py-1.5 rounded border">
            Back
          </button>
          <button type="button" onClick={onOpenWorkspace} className="px-3 py-1.5 rounded bg-blue-600 text-white">
            Workspace
          </button>
        </div>
      </div>
    </main>
  );
}

export default BillingHelpPage;
```

## Step 4: Wire Target Routing (`src/App.Config.ts`, `src/trgCore/trgRouting.ts`, `src/trgCore/TrgPageRenderer.tsx`)
1. Add page/route IDs to `TRG_PAGE_IDS` and `TRG_ROUTE_IDS` in `src/App.Config.ts` (`TrgPageId` is aliased in `src/trgCore/trgRouting.ts`).
2. Add route metadata to `src/trgCore/trgRouting.ts` (`TRG_PAGE_REGISTRY`).
3. Render your page component in `src/trgCore/TrgPageRenderer.tsx` (or via `TRG_PAGE_COMPONENTS` from `src/generated/pages.ui.gen.ts`).

## Step 5: Sync & Verify
```bash
npm run pages:sync
npm run lint
npm test
```
