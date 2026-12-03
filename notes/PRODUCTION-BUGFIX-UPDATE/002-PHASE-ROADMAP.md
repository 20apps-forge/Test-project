# 002 — 4-Phase Scope-Locked Implementation Roadmap (`Phase 01` – `Phase 04`)

**Baseline Anchor:** `Baseline 11` (`notes/BASELINE/11_JSON_PAGE_MANAGER_VERIFIED_BASELINE_FREEZE.md`)

---

## Phase 01 — Critical UI, Routing & Client Telemetry Fixes
- **Resolves:** `BUG-01`, `BUG-02`, `BUG-04`, `BUG-05`
- **Scope Lock:** `src/entryPages/InstagramEntryPage.tsx`, `src/trgpages/SupportPage.tsx`, `src/App.tsx`, `src/core/apiClient.ts`, `src/core/workspaceStore.test.ts`
- **Deliverables:**
  1. Add `disableAutoPopup?: boolean` to `InstagramEntryPageProps` and honor it inside the timed popup `useEffect`.
  2. Guard `PAGE_ICON[targetRouteMeta.id] ?? LifeBuoy` in `SupportPage.tsx` so new target routes never crash.
  3. Use optional chaining `appConfig.pages?.[ENTRY_PAGE_IDS.chats]?.topNav` in `App.tsx` and validate `?chat=` popstate overrides against live `state.chats`.
  4. Add `storageHealthy?: boolean` to `ApiHealthInfo` in `src/core/apiClient.ts` and reflect `storageHealthy === false` in `formatRuntimeDisplay()`.

## Phase 02 — D1 Batch Reconciliation, Edge Concurrency & Security Hardening
- **Resolves:** `BUG-03`, `BUG-06`, `BUG-07`, `BUG-08`
- **Scope Lock:** `src/core/db/sqlStateStore.ts`, `src/core/db/sqlStateStore.test.ts`, `src/core/apiEngine.ts`, `functions/api/cloudflareApi.test.ts`, `server.test.ts`
- **Deliverables:**
  1. Add `DELETE FROM page_configs WHERE page_id NOT IN (...)` to `writeSnapshotWithD1Batch()` in `sqlStateStore.ts`.
  2. Fix `apiEngine.ts` multi-isolate staleness by forcing fresh `syncFromPersistence(true)` when `persistence` is configured on Edge/stateless runtimes or using max-ID safety + `rateLimitMap` periodic expired-entry pruning (`BUG-06`, `BUG-08`).
  3. Add optional `API_AUTH_TOKEN` enforcement option or explicit `REQUIRE_AUTH_FOR_READS` / consistent bearer check for private deployments (`BUG-07`).

## Phase 03 — True Standalone Page Package Decoupling
- **Resolves:** `BUG-09`
- **Scope Lock:** `src/pages/{entry,trg}/**`, `src/entryPages/**`, `src/trgpages/**`, `src/components/**`, `scripts/sync-pages.ts`
- **Deliverables:**
  1. Ensure `src/pages/{entry,trg}/<Page>/` packages can operate cleanly without broken relative imports when copied, keeping legacy barrel paths working via thin re-exports in the reverse direction (`src/entryPages/` -> `src/pages/entry/`) or clean self-contained bundles.

## Phase 04 — Demo-Only Feature Labeling/Cleanup & Final Verification Freeze
- **Resolves:** `DEMO-01`–`DEMO-05`, `BUG-10`
- **Scope Lock:** `src/components/entryPages/ChatsPage/**`, `src/entryPages/InstagramEntryPage.tsx`, `README.md`, `docs/**`, `project/**`, `notes/**`
- **Deliverables:**
  1. Clearly label simulated/demo controls (`DEMO-01`–`DEMO-05`) in UI tooltips/labels and `README.md` so production users have zero misleading expectations (or wire clean feedback banners).
  2. Synchronize `project/` & `notes/` and freeze `Baseline 12`.
