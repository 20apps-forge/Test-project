# Execution Flows

End-to-end runtime sequences from initial page load through user interactions and target routing.

---

## 1. Boot, URL Overrides & Hydration Lifecycle (`t=0ms` -> Mount)

```mermaid
sequenceDiagram
  participant B as Browser / App.tsx
  participant C as App.Config.ts
  participant S as workspaceReducer
  participant API as /api/* (apiEngine)

  B->>C: read GLOBAL_APP_CONFIG + URLSearchParams (?entry, ?trg, ?view)
  alt randomizeOnReload && defaultMode !== 'default'
    B->>B: generateUsaGirlIdentities(9, seed) [zero baseline flash]
  end
  B->>S: init WorkspaceState synchronously
  par Parallel Mount Hydration
    B->>API: GET /api/chats
    B->>API: GET /api/workspace/tasks
    B->>API: GET /api/config
  end
  API-->>B: chats, threads, profileConfig, tasks, appConfig
  B->>S: apply server routing config (only if URL did not override)
  opt hydratedConfig.profiles.randomizeOnReload === true
    B->>API: POST /api/chats/profiles { mode, scope, seed }
    API-->>B: fresh profiles (randomuser-api or builtin-fallback)
    B->>S: SET_CHATS + SET_PROFILE_CONFIG
  end
```

---

## 2. Entry Popup & Timed `autoTrgRouting` Flow

1. **Timed `ChatsEntryPopup` (`src/entryPages/ChatsPage.tsx`):**
   - When `ChatsPage` mounts and `popupConfig.enabled && popupConfig.autoShowOnEntry` (default `true`), a timer runs for `popupConfig.autoShowDelayMs` (`2500ms`).
   - Once shown, outside backdrop clicks do **not** close the card; clicking `Accept` invokes `onAcceptTimedEntryPopup()`, setting `hasAutoRoutedRef.current = true`, dispatching `SET_TRG_PAGE` (`appConfig.routing.activeTrgPageId` -> `'windows-light'`), and switching to `activeView: 'support'`.
   - Clicking `Ignore` or `×` sets `dismissed` state in `ChatsPage` so it stays closed for the session.
2. **Triggered Global `EntryPopup` (`src/runner/entryPopup.tsx`):**
   - Triggered from `TopNav` avatar (`'account-help'`), `ChatInfoPanel` Privacy link (`'privacy-support'`), `InstagramEntryPage`, or `WorkspacePage` (`'manual'`).
   - Resolves route via `resolveTargetByTrigger(sourceTrigger, appConfig.routing)`. If `popup.enabled === false`, routes directly to `activeView: 'support'`; otherwise opens `EntryPopup` with optional target dropdown (`showTargetSelector`) and `Continue` -> `CONTINUE_FROM_POPUP`.
3. **One-Shot `autoTrgRouting` (`src/App.tsx`):**
   - If `appConfig.routing.autoTrgRouting === true` while `state.activeView === 'chats'` and `!hasAutoRoutedRef.current`, schedules a `window.setTimeout` for `appConfig.routing.autoTrgRoutingDelayMs` (`5000ms` default), closes `EntryPopup`, sets `activeTrgPageId`, and switches to `activeView: 'support'`.
   - Returning via **Back** (`SET_VIEW 'chats'`) or `Escape` (`HANDLE_ESCAPE`) does not re-trigger `autoTrgRouting` because `hasAutoRoutedRef.current` stays `true`.
