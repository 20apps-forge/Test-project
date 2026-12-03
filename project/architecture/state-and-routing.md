# State Management, Keyboard Logic, Entry Runner & Target Routing

## 1. Centralized State Store (`src/core/workspaceStore.ts`)
Used in `src/App.tsx` via `useReducer(workspaceReducer, undefined, createInitialWorkspaceState)`.

### `WorkspaceState` Fields
- `activeView`: `'chats' | 'workspace' | 'support'` (`src/core/config.ts`)
- `activeTopTab`: `'home' | 'tv' | 'users' | 'store' | 'gaming'`
- `activeChatId`: `number` (defaults to `4` — `Ahmed Mahmoud HAmmad`)
- `searchQuery` & `activeFilter`: sidebar filter controls (`'All' | 'Unread' | 'Groups' | 'Communities'`)
- `messageDraft`: controlled composer draft text
- `chats` & `threadsByChatId`: conversation list and per-chat timelines
- `tasks`: Workspace & Support follow-up items (`WorkspaceTask[]`)
- `openAccordions`, `isInChatSearchOpen`, `inChatSearchQuery`, `mobileShowThread`, `errorBanner`
- `activeEntryPageId`: `'facebook-messenger' | 'instagram-direct'` (initialized from `GLOBAL_APP_CONFIG.routing.activeEntryPageId` or `?entry=` URL override)
- `activeTrgPageId`: `'support-help' | 'support-privacy' | 'support-account' | 'windows-light'` (defaults to `ACTIVE_TRG_PAGE_ID = 'windows-light'` or `?trg=` URL override)
- `entryPopup`: `{ isOpen: boolean; sourceTrigger: string | null; targetPageId: TrgPageId }` (closed by default; timed `ChatsEntryPopup` on `ChatsPage` triggers via `POPUP_CONFIG.autoShowDelayMs`)
- `profileConfig`: `ProfileConfig` (`mode`, `scope`, `sourceUsed`, `seed`, `updatedAt`; defaults to `createDefaultProfileConfig()`, auto-randomized on boot when `profiles.randomizeOnReload` is `true`)

### Reducer Actions (`workspaceReducer` — 29 Actions)
- Navigation & Provider/Target control: `SET_VIEW`, `SET_TOP_TAB`, `SET_ENTRY_PAGE`, `SET_TRG_PAGE` (also syncs `entryPopup.targetPageId`)
- Entry Popup & Continue flow: `OPEN_ENTRY_POPUP`, `CLOSE_ENTRY_POPUP`, `CONTINUE_FROM_POPUP`
- Conversations & Messaging: `SELECT_CHAT`, `SET_MOBILE_THREAD`, `SET_SEARCH_QUERY`, `SET_FILTER`, `RESET_FILTERS`, `SET_MESSAGE_DRAFT`, `SET_CHATS`, `UPDATE_CHAT`, `SET_THREADS`, `APPEND_THREAD_ITEM`, `TOGGLE_MUTE_CHAT`
- Info & Errors: `TOGGLE_ACCORDION`, `TOGGLE_IN_CHAT_SEARCH`, `SET_IN_CHAT_SEARCH_QUERY`, `SET_ERROR_BANNER`
- Workspace Tasks & Profiles: `SET_TASKS`, `UPDATE_TASK`, `DELETE_TASK`, `ADD_TASK`, `CYCLE_TASK_STATUS`, `SET_PROFILE_CONFIG`
- Keyboard Escape: `HANDLE_ESCAPE`

### Browser URL History Sync (`?view=&entry=&trg=&chat=`)
- When `appConfig.routing.allowUrlOverride` is enabled, `src/App.tsx` synchronizes `activeView`, `activeEntryPageId`, `activeTrgPageId`, and `activeChatId` with `?view=...&entry=...&trg=...&chat=...` via `window.history.replaceState` and listens to `window.addEventListener('popstate', ...)` so browser reloads and Back/Forward navigation preserve the active page and selected conversation.

---

## 2. Escape Key Priority (`HANDLE_ESCAPE` + `src/core/keyboard.ts`)
Triggered by `window.addEventListener('keydown')` in `App.tsx`:
1. If `entryPopup.isOpen` -> closes popup.
2. Else if `isInChatSearchOpen` -> closes in-chat search & clears `inChatSearchQuery`.
3. Else `resolveEscapeAction({ searchQuery, activeView })`:
   - Non-empty `searchQuery` -> `'clear-search'`
   - `activeView === 'workspace' || activeView === 'support'` -> `'return-chats'`
   - Otherwise -> `'none'`

---

## 3. Global Config (`src/App.Config.ts`), Runner (`src/runner/`) & Target Controller (`src/trgCore/`)

### Centralized Config & Timed Auto Target Routing
- `src/App.Config.ts` defines `GLOBAL_APP_CONFIG` (`schemaVersion: 1`, `SITE_CONFIG`, `ROUTING_CONFIG`, `POPUP_CONFIG`, `PROFILE_CONFIG_DEFAULTS`, `PAGES_CONFIG`) alongside `resolveGlobalAppConfig()` and strict `validateAppConfigPatch()` (validating both top-level settings and per-page `pages[pageId]` overrides across all 5 `page.config.tsx` modules while rejecting prototype keys, unknown page/section/field IDs, and blank strings).
- When `routing.autoTrgRouting === true` in `App.tsx` (hydrated from `GET /api/config` and persisted from `WorkspacePage` via `PATCH /api/config`), a one-shot timer (`routing.autoTrgRoutingDelayMs`, default `5000ms`, `hasAutoRoutedRef` guard) automatically navigates from `'chats'` to `routing.activeTrgPageId` without trapping `Back`.

### Control Layers
1. **Entry Routing (`src/runner/entryRouting.tsx`):**
   - Controls which entry provider UI is active via `ACTIVE_ENTRY_PAGE_ID` (`'facebook-messenger'`).
   - `resolveEntryPageId(requestedId)` validates against `ENTRY_PAGE_REGISTRY`.
   - `EntryPageRenderer` renders `ChatsPage` or `InstagramEntryPage` based on `activeEntryPageId` (passing optional `pagesConfig[entryId]`) without duplicating `App.tsx` handlers.
2. **Entry Popup (`src/runner/entryPopup.tsx`):**
   - `buildEntryPopupConfig({ entryPageId, sourceTrigger, requestedTrgPageId, popupConfig, routingConfig })` builds compact dialog features (`title`, `description`, `continueLabel`, `showTargetSelector`, `showWorkspaceShortcut`, `defaultTargetPageId`).
   - Clicking **Continue** triggers `CONTINUE_FROM_POPUP`, closing the popup and opening the resolved target view via `TrgPageRenderer`.
3. **Target Routing & Renderer (`src/trgCore/trgRouting.ts` & `src/trgCore/TrgPageRenderer.tsx`):**
   - Controls target routes via `ACTIVE_TRG_PAGE_ID = 'windows-light'` and `TRG_PAGE_REGISTRY` (`support-help`, `support-privacy`, `support-account`, `windows-light`).
   - `TrgPageRenderer` switches on each route's `componentPageId` (`'support-center'` -> `<SupportPage />`, `'windows-light-page'` -> `<WindowsLightPage />`), forwarding optional `pagesConfig[componentPageId]` with 1:1 `page.config.tsx` defaults.
   - `resolveTargetByTrigger(sourceTrigger, routingConfig)` maps triggers from `routing.triggerTargetMap`:
     - `'privacy-support'` -> `'support-privacy'`
     - `'account-help'` -> `'support-account'`
     - `'instagram-support'` -> `'support-help'`
     - `'manual'` -> `'windows-light'`
     - Unknown -> `resolveTargetPage(routingConfig.activeTrgPageId).id`
