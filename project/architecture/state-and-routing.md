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
- `activeEntryPageId`: `'facebook-messenger' | 'instagram-direct'` (from `ACTIVE_ENTRY_PAGE_ID`)
- `activeTrgPageId`: `'support-help' | 'support-privacy' | 'support-account'` (from `ACTIVE_TRG_PAGE_ID`)
- `entryPopup`: `{ isOpen: boolean; sourceTrigger: string | null; targetPageId: TrgPageId }` (closed by default)
- `profileConfig`: `ProfileConfig` (`mode`, `scope`, `sourceUsed`, `seed`, `updatedAt`; defaults to `createDefaultProfileConfig()`)

### Reducer Actions (`workspaceReducer` — 28 Actions)
- Navigation & Provider/Target control: `SET_VIEW`, `SET_TOP_TAB`, `SET_ENTRY_PAGE`, `SET_TRG_PAGE`
- Entry Popup & Continue flow: `OPEN_ENTRY_POPUP`, `CLOSE_ENTRY_POPUP`, `CONTINUE_FROM_POPUP`
- Conversations & Messaging: `SELECT_CHAT`, `SET_MOBILE_THREAD`, `SET_SEARCH_QUERY`, `SET_FILTER`, `RESET_FILTERS`, `SET_MESSAGE_DRAFT`, `SET_CHATS`, `UPDATE_CHAT`, `SET_THREADS`, `APPEND_THREAD_ITEM`, `TOGGLE_MUTE_CHAT`
- Info & Errors: `TOGGLE_ACCORDION`, `TOGGLE_IN_CHAT_SEARCH`, `SET_IN_CHAT_SEARCH_QUERY`, `SET_ERROR_BANNER`
- Workspace Tasks & Profiles: `SET_TASKS`, `UPDATE_TASK`, `ADD_TASK`, `CYCLE_TASK_STATUS`, `SET_PROFILE_CONFIG`
- Keyboard Escape: `HANDLE_ESCAPE`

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

## 3. Runner (`src/runner/`) & Target Controller (`src/trgCore/`)

### Why Split Into Two Control Layers
1. **Entry Routing (`src/runner/entryRouting.tsx`):**
   - Controls which entry provider UI is active via `ACTIVE_ENTRY_PAGE_ID` (default `'facebook-messenger'`).
   - `resolveEntryPageId(requestedId)` validates against `ENTRY_PAGE_REGISTRY`.
   - `EntryPageRenderer` renders `ChatsPage` or `InstagramEntryPage` based on `activeEntryPageId` without duplicating `App.tsx` handlers.
2. **Entry Popup (`src/runner/entryPopup.tsx`):**
   - `buildEntryPopupConfig({ entryPageId, sourceTrigger, requestedTrgPageId })` builds compact dialog features (`title`, `description`, `continueLabel`, `showTargetSelector`, `showWorkspaceShortcut`, `defaultTargetPageId`).
   - Clicking **Continue** triggers `CONTINUE_FROM_POPUP`, closing the popup and opening the resolved `trgpages/SupportPage`.
3. **Target Routing (`src/trgCore/trgRouting.ts`):**
   - Controls target Support views via `ACTIVE_TRG_PAGE_ID = 'support-help'` and `TRG_PAGE_REGISTRY`.
   - `resolveTargetPage(requestedId)` returns full topic/category metadata with safe fallback.
   - `resolveTargetByTrigger(sourceTrigger)` maps triggers:
     - `'privacy-support'` -> `'support-privacy'`
     - `'account-help'` -> `'support-account'`
     - `'instagram-support'` / `'manual'` / unknown -> `ACTIVE_TRG_PAGE_ID`
