# 001 — Forensic Audit Report: JSON Page Manager & Self-Contained Page Architecture

**Audit Date:** `2026-12-04`  
**Authoritative Baseline:** [`../BASELINE/10_PRODUCTION_READY_VERIFIED_BASELINE_FREEZE.md`](../BASELINE/10_PRODUCTION_READY_VERIFIED_BASELINE_FREEZE.md) (Commit `fd17d7338b6d804e8c0ff02bce260733ef8e81bd`)  
**Repository:** `ha4k/Test-project` (`main`)  
**Audit Scope:** Read-only forensic inspection of page registration, `page.config.tsx` cascade, `App.Config.ts` validation, `globalAsset` registry, `sqlStateStore.ts` persistence, `vite.config.ts` asset bundling, and `server.ts` routing.

---

## 1. Executive Summary

At `Baseline 10`, the application is production-ready for its fixed 5-page set (`facebook-messenger`, `instagram-direct`, `workspace-control`, `support-center`, `windows-light-page`) with `65 / 65` passing tests across `13` suites. However, **adding or removing a page currently requires manual edits across 8–10 separate files**, making drop-in page installation/removal error-prone and incompatible with a browser-based Page Manager tool.

This audit identifies **8 verified structural coupling points (`JPM-01`–`JPM-08`)** and locks the exact file boundaries for a **6-phase refactor** that preserves 100% of existing `Baseline 10` features while enabling zero-edit JSON-driven page management.

---

## 2. Verified Forensic Findings (`JPM-01` – `JPM-08`)

### `JPM-01` — Per-Page Files Are Scattered Across 4 Directories
- **Evidence:** Each page spans:
  1. `src/entryPages/<Page>.tsx` or `src/trgpages/<Page>.tsx` + barrel `index.ts`
  2. `src/components/{entryPages,trgpages}/<Page>/{ui,layout,sections,page.config.tsx}`
  3. `src/globalAsset/{entryPages,trgpages}/<Page>/{photos,videos,audio}/` + `src/globalAsset/index.ts`
  4. `src/App.Config.ts`
- **Impact:** A page cannot be packaged, installed, or deleted as a single folder.

### `JPM-02` — Page Configs Use `.tsx` Files Instead of Pure `.json` Manifests
- **Evidence:** `src/components/entryPages/ChatsPage/page.config.tsx`, `src/components/trgpages/SupportPage/page.config.tsx`, and `src/components/trgpages/windowsLight/page.config.tsx` export TypeScript objects and `resolve*PageConfig()` functions. `src/components/pageConfig.test.ts` enforces zero imports, JSX, or DOM globals.
- **Impact:** Because they are `.tsx` files, a browser-based JSON Page Manager cannot parse or rewrite them without a TypeScript AST parser, even though their data is already 100% JSON-serializable.

### `JPM-03` — Hardcoded Per-Page Validators in `src/App.Config.ts`
- **Evidence:** `src/App.Config.ts` (893 lines) hardcodes `ENTRY_PAGE_IDS`, `PROVIDER_ENTRY_PAGE_IDS`, `TRG_PAGE_IDS`, `TRG_ROUTE_IDS`, `AppPagesConfig`, `PAGES_CONFIG`, `ALLOWED_PAGE_CONFIG_IDS`, and explicit `if/else if` branches in `resolveGlobalAppConfig()` and `validateAppPagesPatch()`.
- **Impact:** Every new page requires writing custom TypeScript interfaces and validator branches in `src/App.Config.ts`.

### `JPM-04` — Hardcoded Entry & Target Routing Switches
- **Evidence:**
  - `src/runner/entryRouting.tsx` hardcodes `ENTRY_PAGE_REGISTRY` and an explicit `if (resolvedId === INSTAGRAM_ENTRY_PAGE_ID)` branch in `EntryPageRenderer()`.
  - `src/trgCore/trgRouting.ts` hardcodes `TRG_PAGE_REGISTRY` (`support-help`, `support-privacy`, `support-account`, `windows-light`).
  - `src/trgCore/TrgPageRenderer.tsx` hardcodes `switch (trgConfig.componentPageId)` with `WINDOWS_LIGHT_TRG_PAGE_ID` and `SUPPORT_TRG_PAGE_ID`.
- **Impact:** Adding or removing a page requires manual edits in 3 routing/renderer files.

### `JPM-05` — No Dual-Runtime Auto-Discovery (Vite + Node + Cloudflare Workers)
- **Evidence:** `server.ts` and `tsx --test` run in Node.js, while `functions/api/[[path]].ts` builds via `wrangler pages functions build` (esbuild). Vite's `import.meta.glob()` does not execute in Node or Cloudflare Workers.
- **Impact:** Auto-discovery MUST use a build-time/pre-script codegen step (`scripts/sync-pages.ts`) producing static TypeScript registries (`src/generated/pages.manifest.gen.ts` for Pure-JSON shared across all runtimes, and `src/generated/pages.ui.gen.ts` for React UI).

### `JPM-06` — Missing Active-Page Removal Fallback
- **Evidence:** `src/App.Config.ts` (`resolveGlobalAppConfig`) and `src/core/db/sqlStateStore.ts` (`load()`) assume `ENTRY_PAGE_IDS.chats` and `TRG_ROUTE_IDS.windowsLight` always exist.
- **Impact:** If a user deletes the currently active `EntryPage` or `trgPage` via Page Manager while an older `app_config` row exists in SQLite/D1/KV, `activeEntryPageId` or `activeTrgPageId` could point to a removed page. A safe fallback to the first installed page in that group is required.

### `JPM-07` — Hardcoded 5-Page Test Assertions
- **Evidence:** `src/components/pageConfig.test.ts` hardcodes `PAGE_CONFIG_FILES` array with 5 fixed paths and asserts exact copy for each.
- **Impact:** Installing or removing a page would break unit tests unless contract tests iterate dynamically over `pages.manifest.gen.ts`.

### `JPM-08` — No Dev-Only `/manage/` Tooling or Production Exclusion Guard
- **Evidence:** `vite.config.ts` (`copy-unbundled-src-assets`) only copies `src/assets` and `src/globalAsset` and strips `dist/assets/aistudio`. There is no `<root>/manage/` browser tool, no dev-only `/manage` route in `server.ts`/`vite.config.ts`, and no exclusion check in build verification.
- **Impact:** We need strict dev-only serving of `/manage/` (`NODE_ENV !== 'production'`), zero imports from `manage/` into `src/`, and automatic exclusion of `manage/` during `.zip` export and production builds.

---

## 3. Per-Phase Scope Lock Matrix

| Phase | Scope Lock (ONLY These Files May Be Created/Modified) | Out-of-Scope (Strictly Untouched) |
| :--- | :--- | :--- |
| **Phase 01** | `src/core/pageManifest.ts` (new), `src/core/pageManifest.test.ts` (new), `src/App.Config.ts`, `src/App.Config.test.ts` | UI components, `server.ts`, `functions/`, `sqlStateStore.ts`, `manage/` |
| **Phase 02** | `src/pages/{entry,trg}/**` (new self-contained packages), `scripts/sync-pages.ts` (new), `src/generated/{pages.manifest.gen.ts,pages.ui.gen.ts}` (generated), `package.json`, `vite.config.ts` | `server.ts`, `functions/`, `sqlStateStore.ts`, `manage/` |
| **Phase 03** | `src/App.Config.ts`, `src/App.tsx`, `src/runner/{entryRouting.tsx,entryPopup.tsx,entryRouting.test.ts}`, `src/trgCore/{trgRouting.ts,TrgPageRenderer.tsx,trgRouting.test.ts}`, `src/core/{workspaceStore.ts,workspaceStore.test.ts}`, `src/core/db/sqlStateStore.ts`, `src/globalAsset/index.ts`, `src/globalAsset/globalAsset.test.ts`, `src/components/pageConfig.test.ts`, `src/entryPages/WorkspacePage.tsx` | `manage/`, `functions/api/[[path]].ts` business logic |
| **Phase 04** | `vite.config.ts`, `server.ts`, `server.test.ts` | `src/pages/**`, `manage/` UI internals, `functions/` |
| **Phase 05** | `manage/index.html` (new), `manage/app.js` (new), `manage/styles.css` (new), `manage/zip.js` (new) | All files under `src/`, `server.ts`, `functions/`, `package.json` |
| **Phase 06** | `README.md`, `AGENTS.md`, `docs/**`, `project/**`, `notes/JSON-PAGE-MANAGER-UPDATE/*`, `notes/MANIFEST.md`, `notes/BASELINE/11_JSON_PAGE_MANAGER_VERIFIED_BASELINE_FREEZE.md` | Application runtime logic (unless fixing a verified gate failure) |
