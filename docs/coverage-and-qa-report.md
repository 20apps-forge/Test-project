# Forensic Audit, Coverage & QA Report

This report records the exact source-to-documentation verification performed across the `messenger-clone` repository (`1.0.0`, `"private": true`).

---

## 1. Forensic Inventory Snapshot

- **Project Type:** Private full-stack React 19 + TypeScript + Vite read-only public SPA with standalone React 19 + Tailwind CSS v4 `admin/` Control Center V2 and dual API backends (Node.js Express + Cloudflare Pages Functions).
- **Distribution Model:** Source repository & Cloudflare Pages / Node.js deployment (`"private": true` in `package.json`; not published to npm).
- **Audited Source & Config Scope:**
  - Root configs: `package.json`, `tsconfig.json`, `vite.config.ts`, `wrangler.toml`, `.nvmrc`, `.node-version`, `.env.example`, `.gitignore`, `index.html`, `metadata.json`, `AGENTS.md`.
  - Backend & Edge: `server.ts`, `server.test.ts`, `src/core/db/{schema,sqlStateStore,nodeDbAdapter}.ts`, `functions/tsconfig.json`, `functions/api/{[[path]],edgeDbAdapter,r2StateStore,kvStateStore,cloudflareApi.test}.ts`, `migrations/0001_initial.sql`, `scripts/cf-auto-provision.ts`.
  - Application Core & Routing: `src/main.tsx`, `src/App.tsx`, `src/App.Config.ts`, `src/index.css`, `src/core/*`, `src/data/*`, `src/globalAsset/index.ts`, `src/runner/*`, `src/trgCore/*`, `src/pages/{entry,trg}/*`, `src/generated/*`, `src/entryPages/*`, `src/trgpages/*`, `src/components/**`, `scripts/sync-pages.ts`, dev-only `manage/`, and standalone `admin/`.

---

## 2. Audit-to-Documentation Coverage Matrix

| Area / Module | Exported Symbols / Endpoints Verified | Primary Reference Doc |
| :--- | :--- | :--- |
| Global Config (`src/App.Config.ts`) | `APP_CONFIG_SCHEMA_VERSION`, `ENTRY_PAGE_IDS`, `PROVIDER_ENTRY_PAGE_IDS`, `TRG_PAGE_IDS`, `TRG_ROUTE_IDS`, `SITE_CONFIG`, `ROUTING_CONFIG`, `POPUP_CONFIG`, `PROFILE_CONFIG_DEFAULTS`, `PAGES_CONFIG`, `GLOBAL_APP_CONFIG`, validators & mergers, all config types | [`reference/configuration.md`](./reference/configuration.md), [`api/functions.md`](./api/functions.md), [`api/types.md`](./api/types.md) |
| Web Standard API Engine (`src/core/apiEngine.ts`) | `createApiEngine`, `ApiEngine`, `ApiIncomingRequest`, `ApiStorageMode`, `ApiEngineStateSnapshot`, `ApiStatePersistence`, `CreateApiEngineOptions`, `ApiErrorBody`, `ServerThreadItem` | [`api/http-and-edge-api.md`](./api/http-and-edge-api.md), [`api/functions.md`](./api/functions.md) |
| Multi-DB Layer (`src/core/db/*`) | `SCHEMA_STATEMENTS` (`7` tables incl. `config_history`), `createSqlStateStore` (zero-Node `db0` SQLite/PostgreSQL/D1 store), `resolveNodePersistence` (`node:sqlite`, `pg`, `neon`, `memory`) | [`guides/integration.md`](./guides/integration.md), [`api/modules.md`](./api/modules.md) |
| Node.js Express Adapter (`server.ts`) | `createApiApp`, `startServer`, `CreateApiAppOptions`, `ApiErrorBody`, `ServerThreadItem` | [`api/modules.md`](./api/modules.md), [`guides/integration.md`](./guides/integration.md) |
| Cloudflare Pages Function (`functions/api/*`, `scripts/cf-auto-provision.ts`) | `onRequest`, `createPagesApiHandler`, `CloudflarePagesEnv`, `createD1Persistence`, `createNeonPersistence`, `createR2StateStore`, `createD1WithR2BackupPersistence`, `createKvStateStore`, `runCloudflareAutoProvision`, `injectWranglerBindings`, `wrangler.toml`, `migrations/0001_initial.sql`, `public/_routes.json`, `public/_headers` | [`api/http-and-edge-api.md`](./api/http-and-edge-api.md), [`guides/integration.md`](./guides/integration.md), [`guides/cloudflare-deployment.md`](./guides/cloudflare-deployment.md) |
| Read-Only Client SDK (`src/core/apiClient.ts`) | `ApiResult<T>`, `setApiClientTimeoutMs`, `getApiClientTimeoutMs`, `clampRuntimeDelayMs`, `fetchAppConfig`, `fetchChats`, `fetchChatMessages` (strictly read-only; zero client-side auth/write helpers) | [`api/functions.md`](./api/functions.md), [`guides/basic-usage.md`](./guides/basic-usage.md) |
| State Store & Config (`src/core/config.ts`, `keyboard.ts`, `workspaceStore.ts`) | `APP_CONFIG`, `INITIAL_WORKSPACE_TASKS` (backend seed), `resolveEscapeAction`, `createInitialWorkspaceState`, `workspaceReducer` (`21` actions) | [`api/functions.md`](./api/functions.md), [`architecture/execution-flow.md`](./architecture/execution-flow.md) |
| Data & Profile Engine (`src/data/mockChats.ts`, `profileGenerator.ts`) | `CHAT_LIST`, `CALL_HISTORY`, `THREAD_ITEMS_BY_CHAT_ID`, `ACCORDION_TITLES`, `filterChats`, `getActiveChat`, `getThreadItems`, `generateUsaGirlIdentities`, `parseRandomUserResults`, `mergeIdentitiesWithBuiltinFallback`, `applyProfilesToChats`, `restoreDefaultChatProfiles`, `normalizeSeed`, `shouldTransformChat`, `createDefaultProfileConfig` | [`api/functions.md`](./api/functions.md), [`architecture/internal-systems.md`](./architecture/internal-systems.md) |
| Entry & Target Runners (`src/runner/*`, `src/trgCore/*`) | `ACTIVE_ENTRY_PAGE_ID`, `ALL_ENTRY_PAGE_IDS`, `ENTRY_PAGE_REGISTRY`, `ENTRY_PAGE_LIST`, `EntryPageRenderer`, `resolveEntryPageId`, `getEntryPageMeta`, `EntryPopup`, `buildEntryPopupConfig`, `ACTIVE_TRG_PAGE_ID`, `TRG_PAGE_REGISTRY`, `TRG_PAGE_LIST`, `TrgPageRenderer`, `resolveTargetPage`, `resolveTargetByTrigger` | [`api/modules.md`](./api/modules.md), [`guides/advanced-usage.md`](./guides/advanced-usage.md) |
| Entry & Target Pages (`src/entryPages/*`, `src/trgpages/*`) | `ChatsPage`, `InstagramEntryPage`, `SupportPage`, `WindowsLightPage`, Page ID constants & prop interfaces (`2` entry + `2` trg active pages) | [`api/modules.md`](./api/modules.md), [`api/types.md`](./api/types.md) |
| Standalone Admin Control Center (`admin/`) | React 19 + Vite 8 + Tailwind CSS v4 + Cloudflare Pages SPA (`AuthGate`, `OverviewSection`, `ConfigSection`, `LiveDataSection` incl. Profiles/Chats/Messages/Tasks, `HistorySection`, `JsonInspectorSection`, `LivePreviewPane`) | [`api/http-and-edge-api.md`](./api/http-and-edge-api.md), `admin/CLOUDFLARE-DEPLOY.md` |
| Isolated UI & Shared Layout (`src/components/**`) | `ErrorBoundary`, `MainLayout` (`src/components/shared/`), `ChatsEntryPopup`, `InstagramEntryPopup`, `TopBannerTrgPopup`, `MainDialogTrgPopup`, `FloatingCardNoticeModel`, `BottomBarNoticeModel`, `resolveWindowsLightBackground`, UI primitives (`Avatar`, `IconButton`, `SearchInput`, `PillTab`, `Card`, `Accordion`, `TopNav`, `Chat*`). | [`api/modules.md`](./api/modules.md), [`architecture/codebase-structure.md`](./architecture/codebase-structure.md) |
| Centralized Asset Registry (`src/globalAsset/index.ts`) | `GLOBAL_ASSET_REGISTRY`, `CHATS_LOCAL_AVATAR_POOL`, `getChatsAvatarPool`, `getPageAssets`, `getPageAssetMediaPath` | [`api/functions.md`](./api/functions.md), [`architecture/internal-systems.md`](./architecture/internal-systems.md) |

---

## 3. Existing Documentation Mismatches Corrected

1. **Pure Read-Only Public App & Admin V2 Sync:** Removed obsolete `WorkspacePage`, `WorkspaceEntryPopup`, `setApiAuthToken`, and `17` dead config fields; documented standalone `admin/` Control Center V2 (`admin/src/**`, `scripts/adminApp.test.ts`, `lint:admin`, `build:admin`) and exact `6` read-only `apiClient.ts` exports + `21` `workspaceReducer` actions.
2. **API Catalog, Security & SQL `config_history` Parity:** Updated [`api/http-and-edge-api.md`](./api/http-and-edge-api.md) and [`reference/configuration.md`](./reference/configuration.md) to reflect production fail-closed `/api/admin/*` (`503 ADMIN_AUTH_NOT_CONFIGURED`), `GET /api/config` `Cache-Control` revalidation (`public, max-age=0, must-revalidate` vs `private, no-store`), multi-origin `CORS_ALLOWED_ORIGIN`, `ADMIN_FRAME_ANCESTORS` CSP, and `7`-table SQL persistence (`config_history`).
3. **Intentional Public Demo Controls Documented (`AUDIT-06` / `DEMO25-01..06`):** Recorded `TopNav` non-home demo tabs, read-only `ChatsPage`/`InstagramEntryPage`/`SupportPage`, static `ChatInfoPanel` `"Customize chat"`, and `windowsLight` local dialog feedback as intentional non-persisted UI mocks.

---

## 4. Validated Commands & Code Examples (`2026-12-04`)

| Check / Example | Execution Command | Verified Scope & Result |
| :--- | :--- | :--- |
| Manifest Codegen | `npm run pages:sync` | **PASS** — `2` entry + `2` trg pages synced |
| API / Edge Security & Caching | `createApiEngine` + Cloudflare Workers | **PASS** — Default fail-closed Edge `/api/admin/*` (`503`), streaming `>100 KB` abort, `ETag`/`304` on config/chats/messages, non-blocking health probe |
| Full Test Suite | `npm test` | **PASS (`128 / 128`)** — `tsx --test` across `16` test files (`src/**/*.test.ts`, `server.test.ts`, `functions/**/*.test.ts`, `scripts/{manageApp,adminApp}.test.ts`) |
| Root Production Build | `npm run build` | **PASS** — `dist/` clean (`manage/` & `admin/` excluded) |
| Standalone Admin Build | `npm run build:admin` | **PASS** — `admin/dist/` isolated (`404.37 kB` max chunk, zero warnings) |
| Cloudflare Pages Build | `npm run cf:build` | **PASS** — `vite build` + `wrangler pages functions build` (`0` `node:`/`react` imports) |
| Security Audit | `npm audit --omit=dev` | **PASS** — `0` production vulnerabilities |

---

## 5. Unverified Areas & Architectural Limitations

- **Live Remote Cloudflare Pages Deployment (`wrangler pages deploy`):** Local Worker compilation (`wrangler pages functions build`) and local `wrangler pages dev dist` (including `--d1 DB=messenger-db`) passed, whereas deploying to an external Cloudflare account (`npm run cf:deploy`) requires account credentials.
- **Shared-Secret API Auth Only (No Multi-User RBAC):** Built-in optional `API_AUTH_TOKEN` (`Authorization: Bearer` / `X-Api-Key`, constant-time verified, with pre-auth per-IP brute-force `429` rate limiting and optional `REQUIRE_AUTH_FOR_READS`) protects single-tenant/shared deployments.
- **Optional Persistence Opt-In:** When zero database env vars or Cloudflare bindings are supplied, `createApiEngine()` defaults safely to volatile `memory` mode until `.env` (`DB_DRIVER` / `SQLITE_PATH` / `DATABASE_URL`) or Cloudflare bindings (`DB` / `DATABASE_URL` / `APP_R2` / `APP_STATE_KV`) are configured.
- **Intentional Non-Persisted Public Demo Controls (`AUDIT-06`):** `TopNav` tabs (`Video`, `Friends`, `Marketplace`, `Gaming`) and `windowsLight` `allow`/`deny` feedback banners operate strictly in local React state on the read-only public app.
- **In-App URL History Synchronization:** When `routing.allowUrlOverride` is enabled (`true` default), `?view=...&entry=...&trg=...&chat=...` overrides are hydrated on boot, kept synchronized via `window.history.replaceState` (deferred until initial `/api/config` hydration finishes), and restored on browser `popstate` events.
