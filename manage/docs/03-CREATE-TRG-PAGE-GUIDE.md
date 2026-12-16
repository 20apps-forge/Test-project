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
import type { TrgPageRendererProps } from '../../../trgCore/TrgPageRenderer';

type BillingHelpPageProps = Omit<
  TrgPageRendererProps,
  'fallbackTrgPageId' | 'pagesConfig' | 'errorBanner' | 'onDismissError'
> & { pageConfig?: Record<string, unknown> };

export function BillingHelpPage({
  activeTrgPageId,
  entryProviderLabel,
  onBackToEntry,
  onSelectTrgPage,
}: BillingHelpPageProps) {
  return (
    <main className="flex-1 overflow-y-auto bg-fb-bg p-6">
      <div className="max-w-3xl mx-auto bg-white rounded-xl p-6 shadow-sm">
        <h1 className="text-xl font-bold">Billing & Refund Center ({activeTrgPageId})</h1>
        <p className="text-sm text-gray-600 mt-1">From: {entryProviderLabel}</p>
        <div className="mt-4 flex gap-3">
          <button type="button" onClick={onBackToEntry} className="px-3 py-1.5 rounded border">
            Back
          </button>
          <button
            type="button"
            onClick={() => onSelectTrgPage('support-help')}
            className="px-3 py-1.5 rounded bg-blue-600 text-white"
          >
            Help Center
          </button>
        </div>
      </div>
    </main>
  );
}

export default BillingHelpPage;
```

## Step 4: Dynamic Target Discovery & Optional `App.Config.ts` Mapping
1. **Automatic discovery via `npm run pages:sync`:** Once synced, `TrgPageRenderer` (`TRG_PAGE_COMPONENTS` in `src/generated/pages.ui.gen.ts`), `trgRouting.ts` (`TRG_PAGE_REGISTRY` and `TRG_PAGE_LIST` via `INSTALLED_TRG_MANIFESTS`), `DEFAULT_PAGES_CONFIG`, `GLOBAL_APP_CONFIG.pages`, and `VALID_TRG_ROUTE_IDS` automatically register and render every `routeId` in your `page.manifest.json`—no manual edits are required in `trgRouting.ts` or `TrgPageRenderer.tsx`.
2. **Optional static defaults in `src/App.Config.ts`:** Only edit `src/App.Config.ts` if you want to make the new target route the default `routing.activeTrgPageId`, add custom `routing.triggerTargetMap` bindings, or expose static TypeScript constants in `TRG_PAGE_IDS` / `TRG_ROUTE_IDS`.

## Step 5: Sync & Verify
```bash
npm run pages:sync
npm run lint
npm test
```
