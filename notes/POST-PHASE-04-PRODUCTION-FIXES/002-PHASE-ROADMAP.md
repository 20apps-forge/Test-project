# `002` — A–Z Phased Implementation Roadmap (`Baseline 13`)

> **Total Phases:** `3` Scope-Locked Phases (`Phase 01` → `Phase 03`)
> **Goal:** Resolve all `9` verified findings (`F-01`–`F-09`) from [`001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md`](./001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md) sequentially without breaking any existing working feature or UI.

---

## Phase 01: Critical Runtime, TypeScript & Config Alignment (`F-01`, `F-02`, `F-03`)
- **Targets:**
  1. **`F-01`:** Parse `REQUIRE_AUTH_FOR_READS` and `FORCE_SYNC_ON_READ` in `server.ts` and `functions/api/[[path]].ts` (defaulting `forceSyncOnRead: true` on Cloudflare Workers when persistent storage is active unless explicitly `'false'`), and document both variables in `.env.example` and `wrangler.toml`.
  2. **`F-02`:** Import `INSTAGRAM_ENTRY_PAGE_ID` from `'../entryPages/InstagramEntryPage'` in `src/runner/entryRouting.tsx`.
  3. **`F-03`:** Raise `profiles.apiTimeoutMs` upper bound in `src/App.Config.ts` (`resolveGlobalAppConfig` & `validateAppConfigPatch`) from `15000` to `60000` ms to match `WorkspacePage/Page.tsx` and `apiClient.ts`.
- **Untouched Guarantee:** Zero changes to chat UI, DB adapters, `/manage/`, or `DEMO-01`–`DEMO-05`.
- **Acceptance Criteria:** TypeScript types resolve cleanly, `apiTimeoutMs` accepts `500..60000` end-to-end, and both Node & Edge runtimes honor `REQUIRE_AUTH_FOR_READS` / `FORCE_SYNC_ON_READ`.

---

## Phase 02: State Concurrency, DB Read Isolation & `/manage/` Hardening (`F-04`, `F-05`, `F-07`)
- **Targets:**
  1. **`F-04`:** Add `MERGE_CHAT_THREAD` action in `src/core/workspaceStore.ts` (or functional merge in `src/App.tsx`) so `handleSelectChat` updates only `[chatId]` without spreading a stale `state.threadsByChatId` closure.
  2. **`F-07`:** Ensure `nodeDbAdapter.ts` (`createPgPoolConnector`, `createNodeNeonHttpConnector`) and `edgeDbAdapter.ts` (`createNeonHttpConnector`) do not leak uncommitted/queued transaction state onto non-transactional reads, and `pg.Pool` `all`/`get` read cleanly when outside `transaction()` callbacks.
  3. **`F-05`:** Update `manage/app.js` `flattenConfig` & `applyFlatEdit` to handle `Array.isArray(v)` safely as JSON-parsed arrays (`type: 'array'`), and guard `editFlatRow` against duplicate `Enter` + `blur` execution and invalid-input blur retention.
- **Untouched Guarantee:** Zero changes to `server.ts`, `[[path]].ts`, `App.Config.ts`, `TopNav.tsx`, or `README.md`.
- **Acceptance Criteria:** Rapid chat switching cannot drop concurrent thread items, array config fields in `/manage/` round-trip as arrays, and DB read/tx boundaries stay clean.

---

## Phase 03: UI Polish, Accessibility & Docs Parity (`F-06`, `F-08`, `F-09`)
- **Targets:**
  1. **`F-06`:** Update `TopNav.tsx` notifications button `aria-label` to reflect live `notificationsCount` (`Notifications, ${notificationsCount} unread` when `> 0`, else `config.notificationsLabel`).
  2. **`F-08`:** Render validated `http://`/`https://` URLs in `ChatInfoPanel.tsx` as clickable `<a href=... target="_blank" rel="noopener noreferrer">` links (falling back to `<span>` for non-URL strings).
  3. **`F-09`:** Update `README.md` Architecture Overview table to accurately list `src/pages/` (actual page packages), `src/entryPages/` & `src/trgpages/` (compatibility barrels), and `manage/`.
- **Untouched Guarantee:** Zero backend, DB, or config schema changes.
- **Acceptance Criteria:** Screen-reader label matches badge count, shared links open safely in a new tab, and `README.md` matches the live repository tree.
