# `002` — Phase Roadmap (`MANAGE-DOCS-PARITY-UPDATE`)

> **Total Phases:** `1` (`Phase 01`)  
> **Baseline:** [`notes/BASELINE/17_MANAGE_DOCS_AUDIT_BASELINE_FREEZE.md`](../BASELINE/17_MANAGE_DOCS_AUDIT_BASELINE_FREEZE.md)

---

## Phase 01: Manage Docs, Props Contract & Sync-Pages Folder Parity
- **Status:** `PENDING` (Awaiting User Approval)
- **Fixes Included:** `MD-01`, `MD-02`, `MD-03`, `MD-04`
- **Strict Scope Lock (Allowed Files Only):**
  1. `manage/schema/trg-page.props.schema.md` (`MD-01`: replace `onLogAction` with `onDecision?: (decision: 'allow' | 'deny') => void;` matching `TrgPageRenderer.tsx` & `windowsLight/Page.tsx`).
  2. `manage/docs/02-CREATE-ENTRY-PAGE-GUIDE.md` (`MD-02`: reference `PROVIDER_ENTRY_PAGE_IDS`, `PAGES_CONFIG`, and `GLOBAL_APP_CONFIG.pages`).
  3. `manage/docs/03-CREATE-TRG-PAGE-GUIDE.md` (`MD-03`: reference `TRG_PAGE_IDS` / `TRG_ROUTE_IDS` in `src/App.Config.ts` and `TrgPageId` in `src/trgCore/trgRouting.ts`).
  4. `scripts/sync-pages.ts` (`MD-04`: add `validation.manifest.folderName !== folderName` guard right after the `group` check).
  5. `notes/MANAGE-DOCS-PARITY-UPDATE/{003,004,005}*.md` (update completion log, error registry, and actual implementation status after Phase 01 commit).
- **Out-of-Scope Guarantee:** Zero changes to React UI components, CSS, DB (`db0`), server routes, Cloudflare functions, or `manage/app.js`.
