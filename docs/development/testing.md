# Testing & Verification

The repository uses Node.js's built-in `node:test` runner executed via `tsx --test` with zero external test framework dependencies.

---

## Verification Commands (`package.json`)

| Check | Command | Coverage |
| :--- | :--- | :--- |
| **Full Test Suite** | `npm test` | Runs `tsx --test 'src/**/*.test.ts' 'server.test.ts' 'functions/**/*.test.ts'` (`41` tests across `11` files). |
| **App TypeScript Lint** | `npm run lint:app` | `tsc --noEmit` against `tsconfig.json` (`exclude: ["dist", "functions", ".wrangler"]`). |
| **Functions TypeScript Lint** | `npm run lint:functions` | `tsc -p functions/tsconfig.json --noEmit` (`@cloudflare/workers-types`, `strict: true`). |
| **Combined Lint** | `npm run lint` | Runs `lint:app && lint:functions`. |

---

## Automated Test Suite Inventory (11 Files, 41 Tests)

| Test File | Scope Verified |
| :--- | :--- |
| `src/App.Config.test.ts` | Schema constants, `resolveGlobalAppConfig`, `validateAppConfigPatch` bounds, prototype-pollution guards, `autoTrgRouting` fields. |
| `src/core/workspaceStore.test.ts` | Initial state, 28 reducer actions (`SELECT_CHAT`, `APPEND_THREAD_ITEM`, `OPEN_ENTRY_POPUP`, `CONTINUE_FROM_POPUP`, `HANDLE_ESCAPE`, `SET_PROFILE_CONFIG`). |
| `src/data/mockChats.test.ts` | `filterChats` (`All`/`Unread`/`Groups`/`Communities` + search), `getActiveChat` null safety, `getThreadItems`. |
| `src/data/profileGenerator.test.ts` | Deterministic Mulberry32 output, `randomuser.me` HTTPS/name validation, fallback padding, `all -> direct` baseline restoration. |
| `src/globalAsset/globalAsset.test.ts` | `GLOBAL_ASSET_REGISTRY`, `logo.webp`, and `girl-01..12.jpg` disk existence, JPEG headers, and unique SHA-256 verification. |
| `src/runner/entryRouting.test.ts` | `resolveEntryPageId`, `getEntryPageMeta`, and `buildEntryPopupConfig`. |
| `src/trgCore/trgRouting.test.ts` | `resolveTargetPage`, `resolveTargetByTrigger`, fallback guards, and `windows-light` registration. |
| `src/components/trgpages/SupportPage/trgPopup.test.ts` | `SUPPORT_TRG_POPUPS` registry and `resolveSupportTrgPopup`. |
| `src/components/trgpages/windowsLight/windowsLight.test.ts` | `resolveWindowsLightBackground` extension priority and remote fallback. |
| `server.test.ts` | End-to-end Express HTTP tests (boot config, messages, read/mute, tasks, `randomuser.me` live/fallback, payload limits). |
| `functions/api/cloudflareApi.test.ts` | Direct Cloudflare Pages Function `onRequest` `EventContext` tests (`GET/PATCH /api/config`, `POST /api/chats/profiles`, messages, tasks, `413` limit). |
