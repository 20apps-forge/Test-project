# Testing & Verification

The repository uses Node.js's built-in `node:test` runner executed via `tsx --test` with zero external test framework dependencies.

---

## Verification Commands (`package.json`)

| Check | Command | Coverage |
| :--- | :--- | :--- |
| **Full Test Suite** | `npm test` | Runs `tsx --test 'src/**/*.test.ts' 'server.test.ts' 'functions/**/*.test.ts'` (`58` tests across `13` files). |
| **App TypeScript Lint** | `npm run lint:app` | `tsc --noEmit` against `tsconfig.json` (`exclude: ["dist", "functions", ".wrangler"]`). |
| **Functions TypeScript Lint** | `npm run lint:functions` | `tsc -p functions/tsconfig.json --noEmit` (`@cloudflare/workers-types`, `strict: true`). |
| **Combined Lint** | `npm run lint` | Runs `lint:app && lint:functions`. |

---

## Automated Test Suite Inventory (13 Files, 58 Tests)

| Test File | Scope Verified |
| :--- | :--- |
| `src/App.Config.test.ts` | Schema constants, `resolveGlobalAppConfig`, `validateAppConfigPatch` bounds, prototype-pollution guards, `autoTrgRouting` & `pages` cascade. |
| `src/components/pageConfig.test.ts` | Zero-import/zero-JSX pure-JSON compliance, roundtrip parity, and `resolve*PageConfig()` fallback across all 5 `page.config.tsx` files. |
| `src/core/db/sqlStateStore.test.ts` | Edge `0`-`node:` import guard, SQLite cold-restart persistence (`pages`, chats, messages, tasks), schema-free future `page_configs`, corrupt JSON recovery, and broken-DB resilience. |
| `src/core/workspaceStore.test.ts` | Initial state, 28 reducer actions, `clampRuntimeDelayMs`, and `formatRuntimeDisplay()` across `cloudflare-kv`, `cloudflare-d1`, `sqlite`, `postgresql`, `memory`, and offline modes. |
| `src/data/mockChats.test.ts` | `filterChats` (`All`/`Unread`/`Groups`/`Communities` + search), `getActiveChat` null safety, `getThreadItems`. |
| `src/data/profileGenerator.test.ts` | Deterministic Mulberry32 output, `randomuser.me` HTTPS/name validation, fallback padding, `all -> direct` baseline restoration. |
| `src/globalAsset/globalAsset.test.ts` | `GLOBAL_ASSET_REGISTRY`, `logo.webp`, and `girl-01..12.jpg` disk existence, JPEG headers, and unique SHA-256 verification. |
| `src/runner/entryRouting.test.ts` | `resolveEntryPageId`, `getEntryPageMeta`, and `buildEntryPopupConfig`. |
| `src/trgCore/trgRouting.test.ts` | `resolveTargetPage`, `resolveTargetByTrigger`, fallback guards, and `windows-light` registration. |
| `src/components/trgpages/SupportPage/trgPopup.test.ts` | `SUPPORT_TRG_POPUPS` registry and `resolveSupportTrgPopup`. |
| `src/components/trgpages/windowsLight/windowsLight.test.ts` | `resolveWindowsLightBackground` extension priority and remote fallback. |
| `server.test.ts` | End-to-end Express HTTP tests, `resolveNodePersistence()` env validation (`sqlite`/`pg`/`neon`/`memory`), cold-restart SQLite persistence, and payload/JSON error guards. |
| `functions/api/cloudflareApi.test.ts` | Direct Cloudflare Pages Function `onRequest` tests, `DB -> DATABASE_URL -> APP_STATE_KV -> memory` precedence, mocked D1 SQL cold-restart persistence, and KV/D1 outage fallback. |
