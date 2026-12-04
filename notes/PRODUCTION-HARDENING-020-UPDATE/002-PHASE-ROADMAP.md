# `002` — A–Z Sequential Phase Roadmap (`PRODUCTION-HARDENING-020-UPDATE`)

- **Baseline Anchor:** `Baseline 25` (`notes/BASELINE/25_PRE_AUDIT_020_HARDENING_BASELINE_FREEZE.md`)
- **Goal:** Resolve all `17` verified production findings (`AUDIT20-01`–`AUDIT20-17`) in `4` strictly isolated, zero-regression phases.

---

## Roadmap Overview

| Phase | Title | Findings Covered | Risk Level | Verification Gate |
| :---: | :--- | :--- | :---: | :--- |
| **Phase 01** | Backend Security, Persistence Fail-Closed, D1 Parameter Safety & Prod Runtime | `AUDIT20-01`, `AUDIT20-02`, `AUDIT20-03`, `AUDIT20-04`, `AUDIT20-05`, `AUDIT20-07`, `AUDIT20-08`, `AUDIT20-14` | High Impact | `pages:sync`, `test`, `lint`, `build`, `cf:build` |
| **Phase 02** | Frontend Mobile Hydration, Popup Escape Isolation, Concurrency & Accessibility | `AUDIT20-06`, `AUDIT20-09`, `AUDIT20-10`, `AUDIT20-11`, `AUDIT20-13`, `AUDIT20-15` | Medium Impact | `pages:sync`, `test`, `lint`, `build`, `cf:build` + Playwright live UI check |
| **Phase 03** | Target Registry Filtering & `/manage/` Tooling Hardening | `AUDIT20-12`, `AUDIT20-16` | Low–Medium Impact | `pages:sync`, `test`, `lint`, `build`, `cf:build` |
| **Phase 04** | Developer Docs & FeatureList 100% Parity Sync | `AUDIT20-17` (9 verified items) | Zero Code Risk | `pages:sync`, `test`, `lint`, `build`, `cf:build` + Doc link/parity audit |

---

## Detailed Phase Execution Plan

### Phase 01 — Backend Security, Data Integrity, D1 Scalability & Node Production Runtime
1. **`AUDIT20-01` (Rate-Limit Before Auth Check):** Run `isRateLimited(request)` **before** `expectedAuthToken` validation on mutating requests (and auth-gated reads when `requireAuthForReads` is enabled and auth fails) so brute-force token guesses are throttled with `429 RATE_LIMITED`.
2. **`AUDIT20-02` (Fail-Closed Pre-Mutation Hydration):** Change `syncFromPersistence(force, failClosedOnError)` so that when `isMutatingRequest === true` and `persistence.load()` throws, `executeBusinessRoute()` immediately returns `503 STORAGE_READ_FAILED` instead of mutating stale in-memory defaults and overwriting live DB state. Keep read-only fallback graceful when `forceSyncOnRead` is false, or propagate read failures cleanly.
3. **`AUDIT20-03` (Cloudflare D1 100-Param Safety + Bounded History/Tasks):**
   - In `src/core/db/sqlStateStore.ts` (`writeSnapshotWithD1Batch`), eliminate unbounded `NOT IN (?, ?, ...)` queries by deleting stale rows cleanly inside the atomic `d1.batch()` (e.g., `DELETE FROM chat_messages` + re-upsert, `DELETE FROM workspace_tasks` + re-upsert, or chunked safe deletes — note: `d1.batch()` executes atomically in a single implicit SQLite transaction on Cloudflare D1, so `DELETE FROM <table>` followed by `INSERT ...` uses **0** `NOT IN` parameters and is 100% atomic!).
   - In `src/core/apiEngine.ts`, enforce safe production caps (`MAX_MESSAGES_PER_CHAT = 500`, `MAX_WORKSPACE_TASKS = 500`) trimming oldest entries beyond cap so in-memory / KV / SQL snapshots never grow unboundedly.
4. **`AUDIT20-04` (Node Production Start Dependency):** Move `"tsx"` from `devDependencies` to `dependencies` in `package.json` so `npm ci --omit=dev && npm start` runs cleanly in Node/Docker/VPS production environments.
5. **`AUDIT20-05` (Safe CORS Default With Auth Token):** When `apiAuthToken` is set and `corsOrigin` is not explicitly provided, omit `Access-Control-Allow-Origin` (same-origin default) instead of emitting `*`. Keep `*` fallback only when `apiAuthToken` is unset and `corsOrigin` is unset (preserving existing local/unauthenticated behavior).
6. **`AUDIT20-07` (Strict `415` on Missing `Content-Type`):** In `readJsonBody()`, reject any non-empty request body when `contentType` is missing OR does not include `application/json` (`415 UNSUPPORTED_MEDIA_TYPE`).
7. **`AUDIT20-08` (Verify `linkedChatId` Existence):** In `POST /api/workspace/tasks`, verify `chats.some((c) => c.id === parsed)` before accepting `linkedChatId`, returning `400 LINKED_CHAT_NOT_FOUND` (or `INVALID_LINKED_CHAT_ID`) if the referenced chat does not exist.
8. **`AUDIT20-14` (Express Header Parity):** Add `Permissions-Policy: camera=(), microphone=(), geolocation=()` to `server.ts` security middleware and attach `Cache-Control: no-store` + resolved CORS headers to Express `413` / `500` error middleware.
9. **Phase 01 Unit Tests:** Add targeted unit tests covering rate-limit-before-auth, fail-closed `persistence.load()` outage before write, D1 batch save with `>105` messages & `>105` tasks, auth-token CORS omission, missing `Content-Type` `415`, invalid `linkedChatId` rejection, and Express headers.

---

### Phase 02 — Frontend Mobile UX, Escape Isolation, Concurrency & Accessibility
1. **`AUDIT20-06` (Preserve Mobile Inbox on Boot Hydration):** Add an optional `preserveMobileView?: boolean` flag to `SELECT_CHAT` (or a dedicated `HYDRATE_DEFAULT_CHAT` action) in `src/core/workspaceStore.ts`, and use it in `src/App.tsx` during initial `refreshFromApi(true)` so desktop still selects `defaultChatId` while mobile stays on the inbox list (`mobileShowThread: false`) unless `?chat=` was explicitly supplied in the URL.
2. **`AUDIT20-09` (Page-Local Popup `Escape` Isolation):**
   - Register `Escape` listeners in capture phase (`true`) with `event.preventDefault(); event.stopImmediatePropagation();` across all 5 local popups (`ChatsEntryPopup`, `InstagramEntryPopup`, `WorkspaceEntryPopup`, `SupportTrgPopup`, `MainDialogTrgPopup`).
   - Guard `App.tsx`'s global `Escape` listener with `if (event.defaultPrevented) return;`.
3. **`AUDIT20-10` (Sequence Guard & In-Flight Submit Locks):**
   - Add a `chatSelectSeqRef` map/counter in `src/App.tsx` so stale `fetchChatMessages(chatId)` / `markChatRead(chatId)` responses from an earlier selection or pre-send fetch never overwrite newer state.
   - Add an in-flight `sendingMessageRef` guard in `handleSendMessage` (`src/App.tsx`) and `isSubmitting` state/ref guard in `SupportPage.handleSubmit` (`src/pages/trg/SupportPage/Page.tsx`).
4. **`AUDIT20-11` (`SupportPage` Real Error Reporting & `maxLength`):**
   - Allow `onSubmitTicket` in `src/App.tsx` / `SupportPage` to return `{ ok: true } | { ok: false; error: string }` (or surface exact API error text) instead of discarding the real error message behind a hardcoded connectivity string.
   - Enforce dynamic `maxLength` on subject (`Math.max(1, 200 - prefix.length)`) and `maxLength={2000}` on details, plus client-side validation before POSTing.
5. **`AUDIT20-13` (Accurate `0`-Unread Notification Label):** Update `notificationsLabel` default in `ChatsPage/page.config.tsx` and `ChatsPage/page.manifest.json` from `'Notifications, 13 unread'` to `'Notifications'` (and re-run `npm run pages:sync`), so `TopNav` announces `'Notifications'` when unread count is `0` and `'Notifications, N unread'` when `N > 0`.
6. **`AUDIT20-15` (`InstagramEntryPage` Filter Visibility / Reset):** Pass `activeFilter` into `InstagramEntryPage` (or show a compact active-filter badge + one-click `Show all` reset button when `activeFilter !== 'All'`) so switching from `ChatsPage` with `Unread`/`Groups` active never silently hides conversations.
7. **Phase 02 Verification:** Update/add `workspaceStore.test.ts` tests + run live Playwright desktop & mobile verification confirming mobile boot shows inbox list, popup `Escape` closes only the popup, and `TopNav` aria-label is accurate.

---

### Phase 03 — Modularity, Target Registry Filtering & `/manage/` Tooling Hardening
1. **`AUDIT20-12` (Installed-Only `TRG_PAGE_REGISTRY` + Core `workspace-control` Delete Guard):**
   - In `src/trgCore/trgRouting.ts`, filter built-in target routes against `INSTALLED_TRG_MANIFESTS` (matching `entryRouting.tsx`'s manifest-driven design) before merging custom installed manifests so uninstalled target packages never leave phantom routes in `TRG_PAGE_LIST`.
   - In `manage/app.js` (`confirmDeletePage`), explicitly protect `workspace-control` (core control center required by `src/App.tsx`) from accidental deletion with a clear toast error.
2. **`AUDIT20-16` (`/manage/` Array Validation, Deferred Blob Revoke & `pageManifest.ts` Deep Array Check):**
   - In `manage/app.js`, call `hasForbiddenKeyDeep(parsed)` inside `applyFlatEdit` for `array` rows and wrap `URL.revokeObjectURL(url)` in `setTimeout(() => URL.revokeObjectURL(url), 1000)` inside `exportCleanZip`.
   - In `src/core/pageManifest.ts` (`validateConfigPatchAgainstShape`), validate array elements recursively against prototype-pollution keys (`__proto__`, `constructor`, `prototype`) and basic element homogeneity if `baseVal.length > 0`.
3. **Phase 03 Unit Tests:** Add tests in `src/trgCore/trgRouting.test.ts`, `src/core/pageManifest.test.ts`, and `scripts/manageApp.test.ts` verifying filtered target registry, protected `workspace-control` deletion guard, and forbidden-key rejection inside arrays.

---

### Phase 04 — Developer Docs & FeatureList 100% Parity Sync
1. **`AUDIT20-17` (Resolve All 9 Verified Doc Mismatches):**
   - `docs/api/functions.md`: Fix `filterChats` (searches `chat.name` + `activeFilter`), `deleteWorkspaceTask` return shape (`{ deletedId: number; tasks: WorkspaceTask[] }`), and `30` `WorkspaceAction` variants (add `MERGE_CHAT_THREAD`).
   - `docs/reference/configuration.md`: Fix `profiles.randomizeOnReload` default (`false`), document `PG_SSL='no-verify'`, and document accurate `FORCE_SYNC_ON_READ` runtime defaults (`true` on Cloudflare persistent bindings & Node `postgresql`/`neon`).
   - `docs/development/testing.md`, `docs/development/release-process.md`, `docs/coverage-and-qa-report.md`: Update test count & file list (`scripts/manageApp.test.ts`, live passing test count after Phases 01–03), update client SDK count (`14` HTTP functions) and `WorkspaceAction` count (`30`), and remove obsolete "No Built-In HTTP Auth" & "No URL History Sync" limitations.
   - `docs/architecture/codebase-structure.md`: Document `src/pages/{entry,trg}/`, `src/generated/`, `scripts/sync-pages.ts`, `manage/`, and compatibility shims `src/entryPages/` + `src/trgpages/`.
2. **Final Verification Gate & Post-Update Baseline Freeze:** Run `npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build`, verify `0` broken docs links, and prepare for `Baseline 26` freeze once user approves.
