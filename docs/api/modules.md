# Modules & Namespaces

Every exported module, runtime entrypoint, React component barrel, and class in the codebase is listed below by domain.

---

## 1. Runtime & Multi-DB Backend Modules

| Module Path | Primary Exports | Runtime Environment | Purpose |
| :--- | :--- | :--- | :--- |
| `src/core/apiEngine.ts` | `createApiEngine`, `ApiEngine`, `ApiIncomingRequest`, `ApiStorageMode`, `ApiStatePersistence`, `CreateApiEngineOptions` | Web Standard (`Node 22+` & Cloudflare Workers) | Zero-Node REST API handler serving all `/api/*` routes. |
| `src/core/db/schema.ts` | `SqlDialect`, `APP_CONFIG_SECTION_KEYS`, `SCHEMA_STATEMENTS` | Web Standard (Edge + Node) | Pure ANSI SQL DDL statements for 7 tables: `app_config`, `page_configs`, `config_history`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`. |
| `src/core/db/sqlStateStore.ts` | `SqlStateStoreOptions`, `createSqlStateStore` | Web Standard (Edge + Node via `db0`) | Zero-Node parameterized `db.sql\`...\`` implementation of `ApiStatePersistence` with serialized write queue, differential pruning, & JSON guards. |
| `src/core/db/nodeDbAdapter.ts` | `NodeDbDriver`, `NodeDbAdapterOptions`, `ResolvedNodePersistence`, `resolveNodePersistence` | Node.js `>=22.12.0` Only | Env-driven `db0` adapter selecting `node:sqlite`, `pg`, `neon`, or `memory`. |
| `server.ts` | `createApiApp`, `mountProductionStaticAssets`, `startServer`, `CreateApiAppOptions`, `ApiErrorBody`, `ServerThreadItem` | Node.js `>=22.12.0` + Express 4 | Local/VPS/cPanel Express `/api/*` + Vite dev or `dist/` SPA host (with optional `ENABLE_ADMIN_STATIC=true`) and DB cleanup on shutdown. |
| `functions/api/[[path]].ts` | `onRequest`, `createPagesApiHandler`, `CloudflarePagesEnv` | Cloudflare Pages Functions | Catch-all edge adapter resolving `DB + APP_R2 -> DB -> DATABASE_URL -> APP_R2 -> APP_STATE_KV -> memory`. |
| `functions/api/edgeDbAdapter.ts` | `D1DatabaseLike`, `isD1DatabaseLike`, `createD1Persistence`, `isValidPostgresConnectionUrl`, `createNeonPersistence` | Cloudflare Workers (Zero Node) | Edge `db0` connectors for Cloudflare D1 (`DB`) and Neon Postgres (`DATABASE_URL`). |
| `functions/api/r2StateStore.ts` | `CLOUDFLARE_R2_STATE_KEY`, `R2ObjectBodyLike`, `R2BucketLike`, `isR2BucketLike`, `R2RevisionConflictError`, `createR2StateStore`, `createD1WithR2BackupPersistence` | Cloudflare Workers (Zero Node) | Cloudflare R2 object persistence (`APP_R2`) supporting standalone `cloudflare-r2` mode (`_r2Rev` optimistic concurrency -> `409 KV_REVISION_CONFLICT`) and `cloudflare-d1+r2` dual primary-D1 + mirrored-R2 backup/failover. |
| `functions/api/kvStateStore.ts` | `CLOUDFLARE_KV_STATE_KEY`, `isKvNamespaceLike`, `createKvStateStore` | Cloudflare Workers | Optional `APP_STATE_KV` JSON blob fallback persistence. |

---

## 2. Core Configuration, Client SDK & State

| Module Path | Primary Exports | Purpose |
| :--- | :--- | :--- |
| `src/App.Config.ts` | `APP_CONFIG_SCHEMA_VERSION`, `ENTRY_PAGE_IDS`, `PROVIDER_ENTRY_PAGE_IDS`, `TRG_PAGE_IDS`, `TRG_ROUTE_IDS`, `SITE_CONFIG`, `ROUTING_CONFIG`, `POPUP_CONFIG`, `PROFILE_CONFIG_DEFAULTS`, `GLOBAL_APP_CONFIG`, `isProviderEntryPageId`, `isTrgRouteId`, `isAppConfigView`, `resolveGlobalAppConfig`, `validateAppConfigPatch` | JSON-serializable single source of truth, schema validation, and safe config override merging. |
| `src/core/config.ts` | `APP_CONFIG`, `INITIAL_WORKSPACE_TASKS`, `AppView`, `TopNavTabId`, `WorkspaceTaskStatus`, `WorkspaceTask` | Core view/task types and derived runtime defaults from `GLOBAL_APP_CONFIG`. |
| `src/core/apiClient.ts` | `ApiResult<T>`, `setApiClientTimeoutMs`, `getApiClientTimeoutMs`, `clampRuntimeDelayMs`, `fetchAppConfig`, `fetchChats`, `fetchChatMessages` | Strictly read-only typed non-throwing browser `fetch` SDK (`8000ms` default timeout; mutations live in standalone `admin/` Control Center V2). |
| `src/core/workspaceStore.ts` | `WorkspaceState`, `WorkspaceAction`, `createInitialWorkspaceState`, `workspaceReducer` | Pure immutable reducer managing 21 UI, chat, profile, and routing actions. |
| `src/core/keyboard.ts` | `EscapeResult`, `resolveEscapeAction` | Pure `Escape` key precedence resolver (`clear-search` vs `return-chats` vs `none`). |

---

## 3. Data & Profile Engine

| Module Path | Primary Exports | Purpose |
| :--- | :--- | :--- |
| `src/data/mockChats.ts` | `CHAT_LIST`, `CALL_HISTORY`, `THREAD_ITEMS_BY_CHAT_ID`, `ACCORDION_TITLES`, `filterChats`, `getActiveChat`, `getThreadItems`, data interfaces | Baseline dataset (`9` chats, call history, thread timelines) and pure selectors. |
| `src/data/profileGenerator.ts` | `USA_GIRL_FIRST_NAMES`, `USA_LAST_NAMES`, `createDefaultProfileConfig`, `normalizeSeed`, `generateUsaGirlIdentities`, `parseRandomUserResults`, `mergeIdentitiesWithBuiltinFallback`, `shouldTransformChat`, `applyProfilesToChats`, `restoreDefaultChatProfiles` | Deterministic Mulberry32 generator (`10,000` unique name pairs) + `randomuser.me` parser/merger. |
| `src/globalAsset/index.ts` | `GLOBAL_ASSET_REGISTRY`, `CHATS_LOCAL_AVATAR_POOL`, `getChatsAvatarPool`, `getPageAssets`, `getPageAssetMediaPath` | Typed registry mapping `entryPages/*` and `trgpages/*` to static local media directories. |

---

## 4. Routing Runners & Page Components

| Module Path | Primary Exports | Purpose |
| :--- | :--- | :--- |
| `src/runner/index.ts` | Re-exports `entryRouting.tsx` and `entryPopup.tsx` | Barrel for entry routing and global `EntryPopup`. |
| `src/runner/entryRouting.tsx` | `ALL_ENTRY_PAGE_IDS`, `ACTIVE_ENTRY_PAGE_ID`, `ENTRY_PAGE_REGISTRY`, `ENTRY_PAGE_LIST`, `resolveEntryPageId`, `getEntryPageMeta`, `resolveEntryComponent`, `EntryPageRenderer` | Manifest-driven registry and decoupled switcher for installed `entry` pages. |
| `src/runner/entryPopup.tsx` | `buildEntryPopupConfig`, `EntryPopup`, `EntryPopupFeatureConfig`, `EntryPopupProps` | Config-driven entry confirmation modal with dynamic destination selector. |
| `src/trgCore/trgRouting.ts` | `ACTIVE_TRG_PAGE_ID`, `TRG_PAGE_REGISTRY`, `TRG_PAGE_LIST`, `resolveTargetPage`, `resolveTargetByTrigger` | Manifest-driven registry and trigger-to-target resolver (`support-help`, `support-privacy`, `support-account`, `windows-light`). |
| `src/trgCore/TrgPageRenderer.tsx` | `TrgPageRenderer`, `TrgPageRendererProps`, `resolveTrgComponent` | Manifest-driven switcher dispatching `TrgPageConfig.componentPageId` to installed `trg` pages. |
| `src/entryPages/index.ts` | `CHATS_ENTRY_PAGE_ID`, `ChatsPage`, `INSTAGRAM_ENTRY_PAGE_ID`, `InstagramEntryPage` | Entry page components (`2` built-in entry surfaces). |
| `src/trgpages/index.ts` | `SUPPORT_TRG_PAGE_ID`, `SupportPage`, `WINDOWS_LIGHT_TRG_PAGE_ID`, `WindowsLightPage` | Target destination page components (`2` built-in target surfaces). |

---

## 5. Page-Isolated UI Namespaces & Shared Primitives

> **Architectural Rule (`/AGENTS.md`):** Page-isolated component directories under `src/components/entryPages/<Page>/` and `src/components/trgpages/<Page>/` must never import components from one another. Only `src/components/shared/` is shared globally. All Admin mutations live in standalone `admin/` (`admin/src/**`).

| Module / Barrel | Primary Exports |
| :--- | :--- |
| `src/components/shared/index.ts` | `ErrorBoundary`, `ErrorBoundaryProps`, `MainLayout`, `MainLayoutProps`. |
| `src/components/entryPages/index.ts` | Namespaces `ChatsPageComponents`, `InstagramEntryPageComponents`. |
| `src/components/entryPages/ChatsPage/index.ts` | `MainLayout` (re-export), `TopNav`, `ChatArea`, `ChatComposer`, `ChatInfoPanel`, `ChatListItem`, `ChatSidebar`, `Accordion`, `Avatar` (`getAvatarInitials`), `Card`, `IconButton`, `PillTab`, `SearchInput`, `ChatsEntryPopup`. |
| `src/components/entryPages/InstagramEntryPage/index.ts` | `Avatar` (`getAvatarInitials`), `IconButton`, `SearchInput`, `InstagramEntryPopup`. |
| `src/components/trgpages/index.ts` | Namespaces `SupportPageComponents`, `WindowsLightComponents`. |
| `src/components/trgpages/SupportPage/index.ts` | Overview `header` & `overview` config defaults (`src/components/trgpages/SupportPage/page.config.ts`). |
| `src/components/trgpages/windowsLight/index.ts` | `WINDOWS_LIGHT_FALLBACK_BG_URL`, `SUPPORTED_BG_EXTENSIONS`, `resolveWindowsLightBackground`, `WINDOWS_LIGHT_TRG_POPUPS`, `TopBannerTrgPopup`, `MainDialogTrgPopup`, `WINDOWS_LIGHT_NOTICE_MODELS`, `FloatingCardNoticeModel`, `BottomBarNoticeModel`. |
