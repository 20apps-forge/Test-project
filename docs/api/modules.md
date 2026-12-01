# Modules & Namespaces

Every exported module, runtime entrypoint, React component barrel, and class in the codebase is listed below by domain.

---

## 1. Runtime & Backend Modules

| Module Path | Primary Exports | Runtime Environment | Purpose |
| :--- | :--- | :--- | :--- |
| `src/core/apiEngine.ts` | `createApiEngine`, `ApiEngine`, `CreateApiEngineOptions`, `ApiErrorBody`, `ServerThreadItem` | Web Standard (`Node 22+` & Cloudflare Workers) | Zero-Node REST API handler serving all `/api/*` routes. |
| `server.ts` | `createApiApp`, `startServer`, `CreateApiAppOptions`, `ApiErrorBody`, `ServerThreadItem` | Node.js `>=22.12.0` + Express 4 | Local dev (`vite.middlewares`) and production SPA + `/api/*` HTTP adapter. |
| `functions/api/[[path]].ts` | `onRequest`, `createPagesApiHandler`, `CloudflarePagesEnv` | Cloudflare Pages Functions (Workers runtime) | Catch-all edge adapter delegating `/api/*` Web Requests to `createApiEngine()`. |

---

## 2. Core Configuration, Client SDK & State

| Module Path | Primary Exports | Purpose |
| :--- | :--- | :--- |
| `src/App.Config.ts` | `APP_CONFIG_SCHEMA_VERSION`, `ENTRY_PAGE_IDS`, `PROVIDER_ENTRY_PAGE_IDS`, `TRG_PAGE_IDS`, `TRG_ROUTE_IDS`, `SITE_CONFIG`, `ROUTING_CONFIG`, `POPUP_CONFIG`, `PROFILE_CONFIG_DEFAULTS`, `GLOBAL_APP_CONFIG`, `isProviderEntryPageId`, `isTrgRouteId`, `isAppConfigView`, `resolveGlobalAppConfig`, `validateAppConfigPatch` | JSON-serializable single source of truth, schema validation, and safe config override merging. |
| `src/core/config.ts` | `APP_CONFIG`, `INITIAL_WORKSPACE_TASKS`, `AppView`, `TopNavTabId`, `WorkspaceTaskStatus`, `WorkspaceTask` | Core view/task types and derived runtime defaults from `GLOBAL_APP_CONFIG`. |
| `src/core/apiClient.ts` | `ApiResult<T>`, `fetchAppConfig`, `updateAppConfig`, `fetchChats`, `applyChatProfiles`, `fetchChatMessages`, `sendChatMessage`, `markChatRead`, `toggleChatMute`, `fetchWorkspaceTasks`, `createWorkspaceTask`, `cycleWorkspaceTask` | Typed non-throwing browser `fetch` SDK (`8000ms` timeout). |
| `src/core/workspaceStore.ts` | `WorkspaceState`, `WorkspaceAction`, `createInitialWorkspaceState`, `workspaceReducer` | Pure immutable reducer managing 28 UI, chat, task, profile, and routing actions. |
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
| `src/runner/entryRouting.tsx` | `ALL_ENTRY_PAGE_IDS`, `ACTIVE_ENTRY_PAGE_ID`, `ENTRY_PAGE_REGISTRY`, `ENTRY_PAGE_LIST`, `resolveEntryPageId`, `getEntryPageMeta`, `EntryPageRenderer` | Registry and dynamic component switcher for `facebook-messenger` and `instagram-direct`. |
| `src/runner/entryPopup.tsx` | `buildEntryPopupConfig`, `EntryPopup`, `EntryPopupFeatureConfig`, `EntryPopupProps` | Config-driven entry confirmation modal with destination selector and workspace shortcut. |
| `src/trgCore/trgRouting.ts` | `ACTIVE_TRG_PAGE_ID`, `TRG_PAGE_REGISTRY`, `TRG_PAGE_LIST`, `resolveTargetPage`, `resolveTargetByTrigger` | Registry and trigger-to-target resolver (`support-help`, `support-privacy`, `support-account`, `windows-light`). |
| `src/trgCore/TrgPageRenderer.tsx` | `TrgPageRenderer`, `TrgPageRendererProps` | Dynamic switcher dispatching `TrgPageConfig.componentPageId` to `WindowsLightPage` or `SupportPage`. |
| `src/entryPages/index.ts` | `CHATS_ENTRY_PAGE_ID`, `ChatsPage`, `INSTAGRAM_ENTRY_PAGE_ID`, `InstagramEntryPage`, `WORKSPACE_ENTRY_PAGE_ID`, `WorkspacePage` | Entry and workspace page components. |
| `src/trgpages/index.ts` | `SUPPORT_TRG_PAGE_ID`, `SupportPage`, `WINDOWS_LIGHT_TRG_PAGE_ID`, `WindowsLightPage` | Target destination page components. |

---

## 5. Page-Isolated UI Namespaces & Shared Error Boundary

> **Architectural Rule (`/AGENTS.md`):** Page-isolated component directories under `src/components/entryPages/<Page>/` and `src/components/trgpages/<Page>/` must never import components from one another. Only `src/components/shared/` is shared globally.

| Module / Barrel | Primary Exports |
| :--- | :--- |
| `src/components/shared/ErrorBoundary.tsx` (via `src/components/shared/index.ts`) | `ErrorBoundary` (React class component wrapping `<App />` in `src/main.tsx` with `getDerivedStateFromError`, `componentDidCatch`, and `"Reload view"` recovery button), `ErrorBoundaryProps`. |
| `src/components/entryPages/index.ts` | Namespaces `ChatsPageComponents`, `InstagramEntryPageComponents`, `WorkspacePageComponents`. |
| `src/components/entryPages/ChatsPage/index.ts` | `MainLayout`, `TopNav`, `ChatArea`, `ChatComposer`, `ChatInfoPanel`, `ChatListItem`, `ChatSidebar`, `Accordion`, `Avatar` (`getAvatarInitials`), `Card`, `IconButton`, `PillTab`, `SearchInput`, `ChatsEntryPopup`. |
| `src/components/entryPages/InstagramEntryPage/index.ts` | `Avatar` (`getAvatarInitials`), `IconButton`, `SearchInput`, `InstagramEntryPopup`. |
| `src/components/entryPages/WorkspacePage/index.ts` | `Card`, `PillTab`, `WorkspaceEntryPopup`. |
| `src/components/trgpages/index.ts` | Namespaces `SupportPageComponents`, `WindowsLightComponents`. |
| `src/components/trgpages/SupportPage/index.ts` | `Card`, `PillTab`, `SupportTrgPopup`, `SUPPORT_TRG_POPUPS`, `resolveSupportTrgPopup`. |
| `src/components/trgpages/windowsLight/index.ts` | `WINDOWS_LIGHT_FALLBACK_BG_URL`, `SUPPORTED_BG_EXTENSIONS`, `resolveWindowsLightBackground`, `WINDOWS_LIGHT_TRG_POPUPS`, `TopBannerTrgPopup`, `MainDialogTrgPopup`, `WINDOWS_LIGHT_NOTICE_MODELS`, `FloatingCardNoticeModel`, `BottomBarNoticeModel`. |
