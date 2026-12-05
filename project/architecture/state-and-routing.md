# State Management, Keyboard Logic, Entry Runner & Target Routing

## 1. Centralized Read-Only Public State Store (`src/core/workspaceStore.ts`)
Used in `src/App.tsx` via `useReducer(workspaceReducer, undefined, createInitialWorkspaceState)`. All public UI interactions remain strictly read-only (`AGENTS.md` Rule #1); persistence mutations live exclusively under `/api/admin/*` in `admin/`.

### `WorkspaceState` Fields
- `activeView`: `'chats' | 'support'` (`AppConfigView` from `src/App.Config.ts`)
- `activeTopTab`: `'home' | 'tv' | 'users' | 'store' | 'gaming'` (`TopNav` demo tabs — `DEMO-01`)
- `activeChatId`: `number` (defaults to `APP_CONFIG.defaultChatId`, resolved post-hydration against dynamic DB chat IDs)
- `searchQuery` & `activeFilter`: sidebar search & chip filter (`'All' | 'Unread' | 'Groups' | 'Communities'`)
- `chats` & `threadsByChatId`: read-only conversation list & per-chat timelines hydrated from `/api/chats`
- `openAccordions`, `isInChatSearchOpen`, `inChatSearchQuery`, `mobileShowThread`, `errorBanner`
- `activeEntryPageId`: resolved `EntryPageId` (defaults from `GLOBAL_APP_CONFIG.routing.activeEntryPageId` or `?entry=` override)
- `activeTrgPageId`: resolved `TrgPageId` (defaults from `GLOBAL_APP_CONFIG.routing.activeTrgPageId` or `?trg=` override)
- `entryPopup`: `{ isOpen: boolean; sourceTrigger: string | null; targetPageId: TrgPageId }` (timed `ChatsEntryPopup` on `ChatsPage` opens via `POPUP_CONFIG.autoShowDelayMs`)
- `profileConfig`: `ProfileConfig` (`mode`, `scope`, `sourceUsed`, `seed`, `updatedAt`; defaults hydrated from server and optionally re-rolled client-side when `profiles.randomizeOnReload` is `true` in `'builtin'` or `'auto'` mode)

### Reducer Actions (`workspaceReducer` — `21` Actions)
- Navigation & Provider/Target control: `SET_VIEW`, `SET_TOP_TAB`, `SET_ENTRY_PAGE`, `SET_TRG_PAGE` (also syncs `entryPopup.targetPageId`)
- Entry Popup & Continue flow: `OPEN_ENTRY_POPUP`, `CLOSE_ENTRY_POPUP`, `CONTINUE_FROM_POPUP`
- Conversations & Messaging (Read-Only UI State): `SELECT_CHAT` (clears ephemeral local `isUnread`/`hasBlueDot` when user explicitly clicks a thread, supports `preserveMobileView`), `SET_MOBILE_THREAD`, `SET_SEARCH_QUERY`, `SET_FILTER`, `RESET_FILTERS`, `SET_CHATS`, `SET_THREADS`, `MERGE_CHAT_THREAD`
- Info, Profiles & Errors: `TOGGLE_ACCORDION`, `TOGGLE_IN_CHAT_SEARCH`, `SET_IN_CHAT_SEARCH_QUERY`, `SET_ERROR_BANNER`, `SET_PROFILE_CONFIG`
- Keyboard Escape: `HANDLE_ESCAPE`

### Conditional Browser URL History Sync (`?view=&entry=&trg=&chat=`)
- When `appConfig.routing.allowUrlOverride` is enabled, `src/App.tsx` waits for initial `/api/config` hydration, synchronizes `?view=...&entry=...&trg=...&chat=...` via `window.history.replaceState` **only** when a value differs from hydrated server defaults (deleting default-matching query params so `/` stays clean), and listens to `window.addEventListener('popstate', ...)` to restore URL overrides or hydrated defaults on Back/Forward navigation.

---

## 2. Escape Key Priority (`HANDLE_ESCAPE` + `src/core/keyboard.ts`)
Triggered by `window.addEventListener('keydown')` in `src/App.tsx`:
1. If `entryPopup.isOpen` -> closes popup.
2. Else if `isInChatSearchOpen` -> closes in-chat search & clears `inChatSearchQuery`.
3. Else `resolveEscapeAction({ searchQuery, activeView })`:
   - Non-empty `searchQuery` -> `'clear-search'`
   - `activeView === 'support'` -> `'return-chats'`
   - Otherwise -> `'none'`

---

## 3. Shared Layout (`src/components/shared/MainLayout.tsx`), Global Config (`src/App.Config.ts`), Runner (`src/runner/`) & Target Controller (`src/trgCore/`)

### Shared App Shell & Dynamic Config
- `MainLayout` lives in `src/components/shared/MainLayout.tsx` (re-exported via `src/components/shared/index.ts`, with `src/components/entryPages/ChatsPage/layout/MainLayout.tsx` delegating to it so removing `ChatsPage` never breaks `App.tsx`). `App.tsx` also guards the top navigation tab strip via `Object.prototype.hasOwnProperty.call(ENTRY_PAGE_REGISTRY, ENTRY_PAGE_IDS.chats)`.
- `src/App.Config.ts` defines `GLOBAL_APP_CONFIG` (`schemaVersion: 1`, `SITE_CONFIG`, `ROUTING_CONFIG`, `POPUP_CONFIG`, `PROFILE_CONFIG_DEFAULTS`, `PAGES_CONFIG`), `resolveGlobalAppConfig(..., installedManifests = PAGE_MANIFESTS)`, and `validateAppConfigPatch(..., installedManifests = PAGE_MANIFESTS)`. Installed entry IDs and target route IDs resolve dynamically from `PAGE_MANIFESTS` (`src/generated/pages.manifest.gen.ts`), and `override.routing.triggerTargetMap` replaces map keys cleanly so deleted trigger mappings stay deleted after persistence.
- When `routing.autoTrgRouting === true` in `src/App.tsx`, a one-shot timer (`routing.autoTrgRoutingDelayMs`, `hasAutoRoutedRef` guard) transitions from `'chats'` to `routing.activeTrgPageId` without trapping `Back`.

### Modular Control Layers
1. **Entry Routing (`src/runner/entryRouting.tsx`):**
   - Builds `ENTRY_PAGE_REGISTRY` & `ENTRY_PAGE_LIST` dynamically from `INSTALLED_ENTRY_MANIFESTS`.
   - `resolveEntryPageId(requestedId, fallbackId)` and `resolveEntryComponent(resolvedId, ENTRY_PAGE_COMPONENTS, INSTALLED_ENTRY_MANIFESTS)` gracefully fall back to the first installed entry manifest (`INSTALLED_ENTRY_MANIFESTS[0]`) with zero static page imports.
2. **Entry Popup (`src/runner/entryPopup.tsx`):**
   - `buildEntryPopupConfig()` and live dropdown switching in `<EntryPopup />` dynamically render destination title (`Continue to ${selectedTarget.title}`), subtitle/category description, `continueLabel`, `showTargetSelector`, and `defaultTargetPageId`.
   - Timed `ChatsPage` auto-popup triggers flow through `resolveTargetByTrigger('manual', appConfig.routing)`.
3. **Target Routing & Renderer (`src/trgCore/trgRouting.ts` & `src/trgCore/TrgPageRenderer.tsx`):**
   - `buildTargetRegistry(INSTALLED_TRG_MANIFESTS)` builds `TRG_PAGE_REGISTRY` strictly from installed target manifests (enriching built-in route metadata only while the owning manifest exists in `src/pages/trg/`).
   - `resolveTrgComponent(componentPageId, TRG_PAGE_COMPONENTS, INSTALLED_TRG_MANIFESTS)` switches dynamically on `TRG_PAGE_COMPONENTS` and falls back to the first installed target page with zero hardcoded page IDs, passing dynamic `secondaryTargetLabel`/`onSelectSecondaryTarget` navigation across multi-target pages (`WindowsLightPage` <-> `SupportPage`).
   - `resolveTargetByTrigger(sourceTrigger, routingConfig)` resolves triggers strictly against `routingConfig.triggerTargetMap` + installed `TRG_PAGE_REGISTRY`.
