# Forensic Audit, Coverage & QA Report

This report records the exact source-to-documentation verification performed across the `messenger-clone` repository (`1.0.0`, `"private": true`).

---

## 1. Forensic Inventory Snapshot

- **Project Type:** Private full-stack React 19 + TypeScript + Vite SPA with dual API backends (Node.js Express + Cloudflare Pages Functions).
- **Distribution Model:** Source repository & Cloudflare Pages / Node.js deployment (`"private": true` in `package.json`; not published to npm).
- **Audited Source & Config Scope:**
  - Root configs: `package.json`, `bun.lock`, `tsconfig.json`, `vite.config.ts`, `wrangler.toml`, `.nvmrc`, `.node-version`, `.env.example`, `.gitignore`, `index.html`, `metadata.json`, `AGENTS.md`.
  - Backend & Edge: `server.ts`, `server.test.ts`, `src/core/db/{schema,sqlStateStore,nodeDbAdapter}.ts`, `functions/tsconfig.json`, `functions/api/{[[path]],edgeDbAdapter,kvStateStore,cloudflareApi.test}.ts`.
  - Application Core & Routing: `src/main.tsx`, `src/App.tsx`, `src/App.Config.ts`, `src/index.css`, `src/core/*`, `src/data/*`, `src/globalAsset/index.ts`, `src/runner/*`, `src/trgCore/*`, `src/pages/{entry,trg}/*`, `src/generated/*`, `src/entryPages/*`, `src/trgpages/*`, `src/components/**`, `scripts/sync-pages.ts`, and dev-only `manage/`.

---

## 2. Audit-to-Documentation Coverage Matrix

| Area / Module | Exported Symbols / Endpoints Verified | Primary Reference Doc |
| :--- | :--- | :--- |
| Global Config (`src/App.Config.ts`) | `APP_CONFIG_SCHEMA_VERSION`, `ENTRY_PAGE_IDS`, `PROVIDER_ENTRY_PAGE_IDS`, `TRG_PAGE_IDS`, `TRG_ROUTE_IDS`, `SITE_CONFIG`, `ROUTING_CONFIG`, `POPUP_CONFIG`, `PROFILE_CONFIG_DEFAULTS`, `PAGES_CONFIG`, `GLOBAL_APP_CONFIG`, validators & mergers, all config types | [`reference/configuration.md`](./reference/configuration.md), [`api/functions.md`](./api/functions.md), [`api/types.md`](./api/types.md) |
| Web Standard API Engine (`src/core/apiEngine.ts`) | `createApiEngine`, `ApiEngine`, `ApiIncomingRequest`, `ApiStorageMode`, `ApiEngineStateSnapshot`, `ApiStatePersistence`, `CreateApiEngineOptions`, `ApiErrorBody`, `ServerThreadItem` | [`api/http-and-edge-api.md`](./api/http-and-edge-api.md), [`api/functions.md`](./api/functions.md) |
| Multi-DB Layer (`src/core/db/*`) | `SCHEMA_STATEMENTS`, `createSqlStateStore` (zero-Node `db0` SQLite/PostgreSQL/D1 store), `resolveNodePersistence` (`node:sqlite`, `pg`, `neon`, `memory`) | [`guides/integration.md`](./guides/integration.md), [`api/modules.md`](./api/modules.md) |
| Node.js Express Adapter (`server.ts`) | `createApiApp`, `startServer`, `CreateApiAppOptions`, `ApiErrorBody`, `ServerThreadItem` | [`api/modules.md`](./api/modules.md), [`guides/integration.md`](./guides/integration.md) |
| Cloudflare Pages Function (`functions/api/*`) | `onRequest`, `createPagesApiHandler`, `CloudflarePagesEnv`, `createD1Persistence`, `createNeonPersistence`, `createKvStateStore`, `wrangler.toml`, `public/_routes.json`, `public/_headers` | [`api/http-and-edge-api.md`](./api/http-and-edge-api.md), [`guides/integration.md`](./guides/integration.md) |
| Typed Client SDK (`src/core/apiClient.ts`) | `ApiResult<T>`, `14` HTTP client functions (`8000ms` default timeout via `setApiClientTimeoutMs()`, optional auth header via `setApiAuthToken()`) | [`api/functions.md`](./api/functions.md), [`guides/basic-usage.md`](./guides/basic-usage.md) |
| State Store & Config (`src/core/config.ts`, `keyboard.ts`, `workspaceStore.ts`) | `APP_CONFIG`, `INITIAL_WORKSPACE_TASKS`, `resolveEscapeAction`, `createInitialWorkspaceState`, `workspaceReducer`, `30` `WorkspaceAction` variants (incl. `MERGE_CHAT_THREAD`), task submit error helpers | [`api/functions.md`](./api/functions.md), [`architecture/execution-flow.md`](./architecture/execution-flow.md) |
| Data & Profile Engine (`src/data/mockChats.ts`, `profileGenerator.ts`) | `CHAT_LIST`, `CALL_HISTORY`, `THREAD_ITEMS_BY_CHAT_ID`, `ACCORDION_TITLES`, `filterChats`, `getActiveChat`, `getThreadItems`, `generateUsaGirlIdentities`, `parseRandomUserResults`, `mergeIdentitiesWithBuiltinFallback`, `applyProfilesToChats`, `restoreDefaultChatProfiles`, `normalizeSeed`, `shouldTransformChat`, `createDefaultProfileConfig` | [`api/functions.md`](./api/functions.md), [`architecture/internal-systems.md`](./architecture/internal-systems.md) |
| Entry & Target Runners (`src/runner/*`, `src/trgCore/*`) | `ACTIVE_ENTRY_PAGE_ID`, `ALL_ENTRY_PAGE_IDS`, `ENTRY_PAGE_REGISTRY`, `ENTRY_PAGE_LIST`, `EntryPageRenderer`, `resolveEntryPageId`, `getEntryPageMeta`, `EntryPopup`, `buildEntryPopupConfig`, `ACTIVE_TRG_PAGE_ID`, `TRG_PAGE_REGISTRY`, `TRG_PAGE_LIST`, `TrgPageRenderer`, `resolveTargetPage`, `resolveTargetByTrigger` | [`api/modules.md`](./api/modules.md), [`guides/advanced-usage.md`](./guides/advanced-usage.md) |
| Entry & Target Pages (`src/entryPages/*`, `src/trgpages/*`) | `ChatsPage`, `InstagramEntryPage`, `WorkspacePage`, `SupportPage`, `WindowsLightPage`, Page ID constants & prop interfaces | [`api/modules.md`](./api/modules.md), [`api/types.md`](./api/types.md) |
| Isolated UI & Popups (`src/components/**`) | `ErrorBoundary`, `ChatsEntryPopup`, `InstagramEntryPopup`, `WorkspaceEntryPopup`, `SupportTrgPopup`, `TopBannerTrgPopup`, `MainDialogTrgPopup`, `FloatingCardNoticeModel`, `BottomBarNoticeModel`, `resolveWindowsLightBackground`, UI primitives (`Avatar`, `IconButton`, `SearchInput`, `PillTab`, `Card`, `Accordion`, `TopNav`, `MainLayout`, `Chat*`) | [`api/modules.md`](./api/modules.md), [`architecture/codebase-structure.md`](./architecture/codebase-structure.md) |
| Centralized Asset Registry (`src/globalAsset/index.ts`) | `GLOBAL_ASSET_REGISTRY`, `CHATS_LOCAL_AVATAR_POOL`, `getChatsAvatarPool`, `getPageAssets`, `getPageAssetMediaPath` | [`api/functions.md`](./api/functions.md), [`architecture/internal-systems.md`](./architecture/internal-systems.md) |

---

## 3. Existing Documentation Mismatches Corrected

1. **Outdated End-User Scope Replaced:** Previous `docs/` files (`docs/settings/`, `docs/workflows/`, `docs/guides/dashboard.md`, etc.) documented UI end-user steps rather than developer APIs and architecture. Replaced with a complete Developer Documentation Suite while keeping `README.md` + `MANIFEST.md` in every directory per `/AGENTS.md`.
2. **Test Command & Count Updated:** Covers `npm test` running **98 / 98** tests across **16** test files (including `App.Config.test.ts`, `pageConfig.test.ts`, `apiClient.test.ts`, `pageManifest.test.ts`, `sqlStateStore.test.ts`, `server.test.ts`, `functions/api/cloudflareApi.test.ts`, and `scripts/manageApp.test.ts`).
3. **Multi-DB & Cloudflare Pages Support Added:** Documented `db0` multi-database SQL persistence (`SQLite`, `PostgreSQL`, `Neon`, `Cloudflare D1` with parameter-safe atomic batching), `APP_STATE_KV`, `wrangler.toml`, `.env.example`, `npm run cf:build`, and `npm run lint:functions`.
4. **Dependency & Script Accuracy Updated:** Reconciled `package.json`, `package-lock.json`, and `bun.lock` (`engines.node >= 22.12.0`, `tsx` in runtime `dependencies`, `db0`, `pg`, `@neondatabase/serverless`, `ws >= 8.23.0` override, and `vite.config.ts` asset filtering).

---

## 4. Validated Commands & Code Examples

| Check / Example | Execution Command | Verified Result |
| :--- | :--- | :--- |
| TypeScript Dual Lint | `npm run lint` | Passed (`0` errors in root app + `functions/tsconfig.json`) |
| Full Test Suite | `npm test` | Passed (`98 / 98` tests across `16` files) |
| Cloudflare Pages Build | `npm run cf:build` | Passed (`vite build` `22` files in `dist/`, `0` `manage/` leaks; Worker compiled with `0` `node:` imports, `0` React leaks) |
| Lockfile & Security Audit | `npm audit --omit=dev` | Passed (`0` production vulnerabilities) |
| Live Dual-Runtime E2E | Express (`DB_DRIVER=sqlite`) + `wrangler pages dev dist --d1 DB=messenger-db` | Passed cross-restart config/task persistence & `0` console errors |

---

## 5. Unverified Areas & Architectural Limitations

- **Live Remote Cloudflare Pages Deployment (`wrangler pages deploy`):** Local Worker compilation (`wrangler pages functions build`) and local `wrangler pages dev dist` (including `--d1 DB=messenger-db`) passed, whereas deploying to an external Cloudflare account (`npm run cf:deploy`) was **not** executed because no Cloudflare API credentials are configured in this sandbox.
- **Shared-Secret API Auth Only (No Multi-User RBAC):** Built-in optional `API_AUTH_TOKEN` (`Authorization: Bearer` / `X-Api-Key`, constant-time verified, with pre-auth per-IP brute-force `429` rate limiting and optional `REQUIRE_AUTH_FOR_READS`) protects single-tenant/shared deployments, while per-user accounts and role-based ACLs are intentionally out of scope.
- **Optional Persistence Opt-In:** When zero database env vars or Cloudflare bindings are supplied, `createApiEngine()` defaults safely to volatile `memory` mode until `.env` (`DB_DRIVER` / `SQLITE_PATH` / `DATABASE_URL`) or Cloudflare bindings (`DB` / `DATABASE_URL` / `APP_STATE_KV`) are configured.
- **In-App URL History Synchronization:** When `routing.allowUrlOverride` is enabled (`true` default), `?view=...&entry=...&trg=...&chat=...` overrides are hydrated on boot, kept synchronized via `window.history.replaceState` (deferred until initial `/api/config` hydration finishes), and restored on browser `popstate` events (preserving mobile inbox view without clearing unread flags).
- **No Git Repository Metadata / CI Pipeline:** `.git/` and `.github/workflows/` are not present in this workspace.
