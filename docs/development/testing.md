# Testing & Verification

The repository uses Node.js's built-in `node:test` runner executed via `tsx --test` with zero external test framework dependencies.

---

## Verification Commands (`package.json`)

| Check | Command | Coverage |
| :--- | :--- | :--- |
| **Full Test Suite** | `npm test` | Runs `tsx --test 'src/**/*.test.ts' 'server.test.ts' 'functions/**/*.test.ts' 'scripts/manageApp.test.ts'` (`98` tests across `16` files; runs `pretest` `npm run pages:sync` first). |
| **App TypeScript Lint** | `npm run lint:app` | `tsc --noEmit` against `tsconfig.json` (`exclude: ["dist", "functions", ".wrangler"]`). |
| **Functions TypeScript Lint** | `npm run lint:functions` | `tsc -p functions/tsconfig.json --noEmit` (`@cloudflare/workers-types`, `strict: true`). |
| **Combined Lint** | `npm run lint` | Runs `lint:app && lint:functions`. |

---

## Automated Test Suite Inventory (16 Files, 98 Tests)

| Test File | Scope Verified |
| :--- | :--- |
| `src/App.Config.test.ts` | Schema constants, `resolveGlobalAppConfig`, `validateAppConfigPatch` bounds, nested allowlists, prototype-pollution guards, `autoTrgRouting` & `pages` cascade. |
| `src/components/pageConfig.test.ts` | Zero-import/zero-JSX pure-JSON compliance, roundtrip parity, `notificationsLabel` accuracy, and `resolve*PageConfig()` fallback across all 5 `page.config.tsx` files. |
| `src/core/apiClient.test.ts` | Typed HTTP client timeout/auth headers, conditional `Content-Type`, HTTP `status` propagation, and `extractSafeHttpUrl()` parsing. |
| `src/core/pageManifest.test.ts` | Strict `validatePageManifest()` schema rules, `resolveConfigFromShape()`, and `validateConfigPatchAgainstShape()` including array prototype-key & element-type validation. |
| `src/core/db/sqlStateStore.test.ts` | Edge `0`-`node:` import guard, SQLite/PostgreSQL/D1 persistence (`pages`, chats, messages, empty tasks), parameter-safe D1 batching, nested transaction guard, corrupt JSON recovery, and outage propagation. |
| `src/core/workspaceStore.test.ts` | Initial state, `30` reducer actions (incl. `MERGE_CHAT_THREAD`, `preserveMobileView`), task submit error helpers, `clampRuntimeDelayMs`, and `formatRuntimeDisplay()` across all storage modes. |
| `src/data/mockChats.test.ts` | `filterChats` (`All`/`Unread`/`Groups`/`Communities` + `chat.name` search), `getActiveChat` null safety, `getThreadItems`. |
| `src/data/profileGenerator.test.ts` | Deterministic Mulberry32 output, `randomuser.me` HTTPS/name validation, fallback padding, `all -> direct` baseline restoration. |
| `src/globalAsset/globalAsset.test.ts` | `GLOBAL_ASSET_REGISTRY`, `logo.webp`, and `girl-01..12.jpg` disk existence, JPEG headers, and unique SHA-256 verification. |
| `src/runner/entryRouting.test.ts` | `resolveEntryPageId`, `getEntryPageMeta`, and `buildEntryPopupConfig`. |
| `src/trgCore/trgRouting.test.ts` | `buildTargetRegistry`, `mergeInstalledTargetManifests`, `resolveTargetPage`, `resolveTargetByTrigger`, fallback guards, and uninstalled built-in route exclusion. |
| `src/components/trgpages/SupportPage/trgPopup.test.ts` | `SUPPORT_TRG_POPUPS` registry and `resolveSupportTrgPopup`. |
| `src/components/trgpages/windowsLight/windowsLight.test.ts` | `resolveWindowsLightBackground` extension priority and remote fallback. |
| `server.test.ts` | End-to-end Express HTTP tests, pre-auth brute-force `429`, fail-closed `503` mutation guard, missing `Content-Type` `415`, same-origin auth CORS, `linkedChatId` validation, `Permissions-Policy`, `resolveNodePersistence()`, and cold-restart SQLite persistence. |
| `functions/api/cloudflareApi.test.ts` | Direct Cloudflare Pages Function `onRequest` tests, `DB -> DATABASE_URL -> APP_STATE_KV -> memory` precedence, strict 100-param D1 batch ceiling (`105+` msgs/tasks), Neon HTTP, and KV/D1 outage `503` handling. |
| `scripts/manageApp.test.ts` | Isolated `node:vm` sandbox tests for dev-only `manage/{app,zip}.js`: manifest schema parity, path traversal guard, core `workspace-control` delete guard, array prototype-key rejection, deferred ZIP Blob revoke, CRC-32/bounds/ZIP-bomb caps, and `manage/` export exclusion. |
