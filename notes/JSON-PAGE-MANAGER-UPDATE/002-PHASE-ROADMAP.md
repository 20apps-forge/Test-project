# 002 — Phased Implementation Roadmap (`Phase 01` – `Phase 06`)

**Baseline Anchor:** `Baseline 10` (`notes/BASELINE/10_PRODUCTION_READY_VERIFIED_BASELINE_FREEZE.md`)  
**Execution Rule:** Complete each phase strictly within its Scope Lock, run `npm run lint && npm test && npm run cf:build`, and record completion in `003-PHASE-COMPLETION-LOG.md` before starting the next phase.

---

## Phase 01 — Unified `page.manifest.json` Schema & Generic Validator
- **Resolves:** `JPM-02`, `JPM-03`
- **Scope Lock:** `src/core/pageManifest.ts`, `src/core/pageManifest.test.ts`, `src/App.Config.ts`, `src/App.Config.test.ts`
- **Deliverables:**
  1. Define `PageManifestJson` interface (`schemaVersion`, `pageId`, `group: 'entry' | 'trg'`, `routeIds`, `meta`, `assets`, `config`).
  2. Implement generic, prototype-safe, 100% Web-Standard `resolveConfigFromShape(defaultConfig, override)` and `validateConfigPatchAgainstShape(defaultConfig, rawPatch, pathPrefix)` supporting nested objects, `string`, `number`, `boolean`, and fixed-key record maps (such as `trgPopups`).
  3. Add unit tests in `src/core/pageManifest.test.ts` covering valid patches, invalid types, unknown keys, `__proto__` rejection, and roundtrip JSON serialization.
- **Verification Gate:** `npm run lint && npm test`

## Phase 02 — Self-Contained Page Packages & Zero-Edit Codegen (`scripts/sync-pages.ts`)
- **Resolves:** `JPM-01`, `JPM-05`
- **Scope Lock:** `src/pages/{entry,trg}/**`, `scripts/sync-pages.ts`, `src/generated/{pages.manifest.gen.ts,pages.ui.gen.ts}`, `package.json`, `vite.config.ts`
- **Deliverables:**
  1. Create self-contained packages for all 5 pages under `src/pages/entry/{ChatsPage,InstagramEntryPage,WorkspacePage}/` and `src/pages/trg/{SupportPage,windowsLight}/`, each containing `page.manifest.json`, `Page.tsx` (+ isolated components), and `assets/`.
  2. Implement `scripts/sync-pages.ts` to scan `src/pages/{entry,trg}/*/` and emit:
     - `src/generated/pages.manifest.gen.ts` (Pure-JSON manifests + `INSTALLED_ENTRY_PAGE_IDS`, `INSTALLED_TRG_PAGE_IDS`, `INSTALLED_TRG_ROUTES`, `DEFAULT_PAGES_CONFIG`).
     - `src/generated/pages.ui.gen.ts` (React `Page` component map + asset URL map).
  3. Add `"pages:sync": "tsx scripts/sync-pages.ts"` and hook `predev`, `prebuild`, `precf:build`, `pretest` in `package.json`.
  4. Update `vite.config.ts` (`copy-unbundled-src-assets`) to copy `src/pages/**/assets/**` cleanly into `dist/` while excluding `.ts`/`.tsx`/`.json`/`.gitkeep`.
- **Verification Gate:** `npm run pages:sync && npm run lint && npm run cf:build`

## Phase 03 — Dynamic Registry, Routing, Safe Removal Fallback & Contract Tests
- **Resolves:** `JPM-04`, `JPM-06`, `JPM-07`
- **Scope Lock:** `src/App.Config.ts`, `src/App.tsx`, `src/runner/*`, `src/trgCore/*`, `src/core/workspaceStore.ts`, `src/core/db/sqlStateStore.ts`, `src/globalAsset/*`, `src/components/pageConfig.test.ts`, `src/entryPages/WorkspacePage.tsx`
- **Deliverables:**
  1. Refactor `src/App.Config.ts` to source `PAGES_CONFIG`, `ENTRY_PAGE_IDS`, `TRG_PAGE_IDS`, and `TRG_ROUTE_IDS` dynamically from `src/generated/pages.manifest.gen.ts`, using Phase 01 generic resolvers/validators.
  2. Refactor `entryRouting.tsx`, `trgRouting.ts`, and `TrgPageRenderer.tsx` to render dynamically from `pages.ui.gen.ts` and `pages.manifest.gen.ts` (zero hardcoded `if/switch` per page).
  3. Add active-page removal fallback in `resolveGlobalAppConfig()` and `workspaceStore.ts` so removing an active page never breaks boot or DB hydration.
  4. Update `sqlStateStore.ts` to ignore orphaned `page_configs` rows for uninstalled pages on `load()` and clean up stale `page_configs` rows on `save()`.
  5. Convert `pageConfig.test.ts` and `globalAsset.test.ts` to dynamic contract tests across all installed manifests.
- **Verification Gate:** `npm run lint && npm test && npm run cf:build`

## Phase 04 — Dev-Only `/manage/` Route Isolation & Production Exclusion
- **Resolves:** `JPM-08`
- **Scope Lock:** `vite.config.ts`, `server.ts`, `server.test.ts`
- **Deliverables:**
  1. Add dev-only static handler (`NODE_ENV !== 'production'`) in `server.ts` and `vite.config.ts` serving `<root>/manage/` at `/manage` and `/manage/*` with `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`.
  2. In `NODE_ENV === 'production'`, ensure `/manage` is NOT served and falls through to normal SPA handling.
  3. Add tests in `server.test.ts` verifying `/manage` is disabled in production and `dist/` + `.wrangler/functions-dist/` contain zero `manage/` files.
- **Verification Gate:** `npm run lint && npm test && npm run cf:build`

## Phase 05 — `/manage/` Browser-Based Page Manager & JSON Session Editor
- **Resolves:** User Page Manager UI & Clean `.zip` Export Requirements
- **Scope Lock:** `manage/` only (`manage/index.html`, `manage/app.js`, `manage/styles.css`, `manage/zip.js`)
- **Deliverables:**
  1. Build a dark-themed browser-based **Page Manager** inside `manage/` modeled on `Page-manager-UI-example-reference.html` with zero external CDN dependencies (offline-safe).
  2. Support Import Project (`.zip`/folder), Grouped `EntryPages`/`trgPages` tables, Schema-Protected Page Detail & JSON Config Editor, Install/Remove Page, Live Dev Preview (`/`), In-Browser Regenerate (`pages.manifest.gen.ts` + `pages.ui.gen.ts`), Changes diff view, Live Logs, and Clean `.zip` Export (strictly excluding `manage/`, `node_modules/`, `dist/`, `.wrangler/`, `.git/`, `data/*.sqlite`).
- **Verification Gate:** Manual/headless verification of `/manage/` UI + `npm run lint && npm test && npm run cf:build`

## Phase 06 — Final Verification, Deletion Safety Check, Docs Sync & Baseline 11 Freeze
- **Scope Lock:** `README.md`, `AGENTS.md`, `docs/**`, `project/**`, `notes/**`
- **Deliverables:**
  1. Verify deleting `manage/` temporarily leaves `npm run lint && npm test && npm run cf:build` 100% passing.
  2. Synchronize `README.md`, `AGENTS.md`, `docs/`, and `project/` with the new `src/pages/` + `page.manifest.json` + `/manage/` architecture.
  3. Finalize `003-PHASE-COMPLETION-LOG.md`, `004-ERROR-HANDLING.md`, `005-ACTUAL-IMPLEMENTATION-STATUS.md`, and freeze `notes/BASELINE/11_JSON_PAGE_MANAGER_VERIFIED_BASELINE_FREEZE.md`.
