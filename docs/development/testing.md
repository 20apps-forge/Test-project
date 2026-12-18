# Testing & Verification

The repository uses Node.js's built-in `node:test` runner executed via `tsx --test` with zero external test framework dependencies.

---

## Verification Commands (`package.json`)

| Check | Command | Coverage |
| :--- | :--- | :--- |
| **Full Test Suite** | `npm test` | Runs `tsx --test 'src/**/*.test.ts' 'server.test.ts' 'functions/**/*.test.ts' 'scripts/manageApp.test.ts' 'scripts/adminApp.test.ts'` (`160` tests across `16` files; `pretest` runs `pages:sync` and builds `admin/dist` when missing). |
| **App TypeScript Lint** | `npm run lint:app` | `tsc --noEmit` against `tsconfig.json` (`exclude: ["dist", "functions", ".wrangler"]`). |
| **Functions TypeScript Lint** | `npm run lint:functions` | `tsc -p functions/tsconfig.json --noEmit` (`@cloudflare/workers-types`, `strict: true`). |
| **Admin TypeScript Lint** | `npm run lint:admin` | `tsc --noEmit` inside `admin/`. |
| **Combined Lint** | `npm run lint` | Runs `lint:app && lint:functions && lint:admin`. |

---

## Automated Test Suite Inventory (16 Files, 160 Tests)

| Test File | Scope Verified |
| :--- | :--- |
| `src/App.Config.test.ts` | Schema constants, `resolveGlobalAppConfig` (`triggerTargetMap` exact key replacement), `validateAppConfigPatch` bounds & `200`/`2000` string length caps (`ADMIN-BE-06`), shared `popup` UX & dismiss-lock fields (`POP-01`, `lockPopup`/`showIgnoreButton`/`allowEscapeClose`), mixed-type `entryPopup` & `windows-light-page` validation (`POP-03`, `ERR-POP-01..02`), nested allowlists, prototype-pollution guards, `autoTrgRouting` & `pages` cascade. |
| `src/components/pageConfig.test.ts` | Zero-import/zero-JSX pure-JSON compliance across all `5` page configs (incl. `VidOxo01EntryPage/page.config.tsx`), 1:1 manifest parity, zero empty strings, `notificationsLabel`, `entryPopup`, & `windowsLight` mixed-type manifest parity, `resolveVidOxo01PageConfig()` numeric clamping (`ERR-VID-01`), array sanitization/fallback (`ERR-VID-02`), and `resolve*PageConfig()` fallback across all per-page `page.config.tsx` modules. |
| `src/core/apiClient.test.ts` | Read-only typed HTTP client timeout guards (`apiTimeoutMs`), HTTP `status` propagation, and `extractSafeHttpUrl()` parsing. |
| `src/core/pageManifest.test.ts` | Strict `validatePageManifest()` schema rules, `resolveConfigFromShape()`, and `validateConfigPatchAgainstShape()` including array prototype-key & element-type validation. |
| `src/core/db/sqlStateStore.test.ts` | Edge `0`-`node:` import guard, SQLite/PostgreSQL/Neon/D1 persistence (`7` tables incl. `config_history`), pinned `pg` `txClient` transaction reads, Neon HTTP timeouts, non-blocking `/api/admin/health` ping, differential D1 pruning, corrupt JSON recovery, and outage propagation. |
| `src/core/workspaceStore.test.ts` | Initial state, `21` reducer actions (incl. `MERGE_CHAT_THREAD`, `preserveMobileView`), `clampRuntimeDelayMs`, and `formatRuntimeDisplay()` across all storage modes. |
| `src/data/mockChats.test.ts` | `filterChats` (`All`/`Unread`/`Groups`/`Communities` + `chat.name` search), `getActiveChat` null safety, `getThreadItems`. |
| `src/data/profileGenerator.test.ts` | Deterministic Mulberry32 output, `randomuser.me` HTTPS/name validation, fallback padding, `all -> direct` baseline restoration. |
| `src/globalAsset/globalAsset.test.ts` | `GLOBAL_ASSET_REGISTRY`, `logo.webp`, `windowsLight` `bg.png`/`logo.png`/`icon.svg`/popup SVGs, and `girl-01..12.jpg` disk existence, JPEG headers, and unique SHA-256 verification. |
| `src/runner/entryRouting.test.ts` | `resolveEntryPageId` & `getEntryPageMeta` across `facebook-messenger`, `instagram-direct`, & `vid-oxo-01`, `resolveEntryComponent` modular removal fallback, `App.tsx` shared `MainLayout` decoupling, dynamic `EntryPopup` copy (`buildEntryPopupConfig`), independent per-page `resolveTimedEntryPopupSettings()` + `ERR-VID-03` `sessionStorage` guards, and shared popup UX (`POP-01..02`). |
| `src/trgCore/trgRouting.test.ts` | `buildTargetRegistry`, `mergeInstalledTargetManifests`, `resolveTargetPage`, `resolveTargetByTrigger`, `resolveTrgComponent` modular removal fallback, and uninstalled built-in route exclusion. |
| `src/components/trgpages/windowsLight/windowsLight.test.ts` | `windowsLight` background image discovery (`bg.png`), `trgPopup` & `noticeModel` registry resolution, `GLOBAL_ASSET_REGISTRY` favicon/popup icon wiring, removed cross-page routing buttons, fixed bottom-right `FloatingCardNoticeModel` positioning, and per-popup controls + shared `showCloseIcon` (`POP-03`, `ERR-POP-05`). |
| `server.test.ts` | End-to-end Express HTTP tests, `ETag`/`304` on `/api/config`, `/api/chats`, `/api/chats/:id/messages`, and `/api/admin/config`, optional `If-Match` optimistic concurrency (`409 CONFIG_REVISION_CONFLICT`), no-op `PATCH /api/admin/config` (`unchanged: true`), `rollback`/`reset` atomic profile sync, `400 INVALID_SEED` & missed-call rename sync, `ReadableStream` >100 KB early abort, pre-auth brute-force `429`, fail-closed `503` mutation guard, `403 ADMIN_ONLY` public write locks, `ENABLE_ADMIN_STATIC` (`true` -> `/admin/`, `false` -> `404`), `Permissions-Policy`, `resolveNodePersistence()`, and cold-restart SQLite persistence. |
| `functions/api/cloudflareApi.test.ts` | Direct Cloudflare Pages Function `onRequest` tests, default fail-closed `/api/admin/*` (`503 ADMIN_AUTH_NOT_CONFIGURED`), `DB + APP_R2 -> DB -> DATABASE_URL -> APP_R2 -> APP_STATE_KV -> memory` precedence, `cloudflare-d1+r2` dual primary/mirror failover, `cloudflare-r2` standalone `_r2Rev` optimistic concurrency (`409 KV_REVISION_CONFLICT`), idempotent 1st-build create vs 2nd-build reuse in `scripts/cf-auto-provision.ts`, differential D1 batching (`105+` msgs/tasks), Neon HTTP timeout, `KvRevisionConflictError`, and `ETag`/`304` cache headers. |
| `scripts/manageApp.test.ts` | Isolated `node:vm` sandbox tests for dev-only `manage/{app,zip}.js`: manifest schema parity, path traversal guard, `meta` editor + validation, read-only status badges, `loadLiveDevRuntimeStatus()` health parity, array prototype-key rejection, deferred ZIP Blob revoke, CRC-32/bounds/ZIP-bomb caps, and `manage/` + `admin/{node_modules,dist}` export exclusion. |
| `scripts/adminApp.test.ts` | Admin Control Center V2 source & rebuilt `admin/dist/` bundle contract tests: React `ErrorBoundary`, groupwise collapsible sidebar dropdowns & Drawer ARIA guards (`SBA-01`..`SBA-05`), exact page `folderName` resolution (`PageN-01`..`PageN-04`), `Global App Config` (`Shared Popup & Redirect Runner` `11` fields) vs `Chat & Profile Defaults` separation (`POP-04`, `ERR-POP-06`), `sessionStorage` active-tab persistence + `If-Match` `configRevision` conflict guard + `401`/`403` session cleanup, cross-section diff save & unified `beforeunload` guard, JSON syntax validation & field-aware `getNumericRule()` bounds/hints (`VID-04`, `ERR-VID-06`), page-aware `LivePreviewPane` (`page:vid-oxo-01` -> `entry=vid-oxo-01`), flat `--radius: 0rem` tokens, `LiveDataSection` concurrency/validation guards, and isolated `admin/package.json` + Vite vendor chunking. |
