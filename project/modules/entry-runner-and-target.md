# Entry Pages, Runner, Target Controller & Target Support Pages

## 1. Provider Entry Pages (`src/entryPages/`)
Replaced legacy `src/pages/` so entry surfaces are isolated by provider ID:
- `ChatsPage.tsx` (`CHATS_ENTRY_PAGE_ID = 'facebook-messenger'`): Composes `ChatSidebar`, `ChatArea`, and `ChatInfoPanel` as the default Facebook Messenger 3-column interface, and syncs `<link rel="icon">` to `src/globalAsset/entryPages/ChatsPage/photos/logo.webp` on mount.
- `InstagramEntryPage.tsx` (`INSTAGRAM_ENTRY_PAGE_ID = 'instagram-direct'`): Compact Direct inbox & messaging thread interface template sharing backend `chats`, `threadsByChatId`, composer handlers, mobile `Back to chats`, and `"Support"` / `"Support Center"` navigation (`onOpenEntryPopup('instagram-support')`).
- `WorkspacePage.tsx` (`WORKSPACE_ENTRY_PAGE_ID = 'workspace-control'`): Non-modal **Task & Workspace Control** hub managing:
  - **Entry & Target Support Runner:** Select `activeEntryPageId` (`runner/entryRouting`) and `activeTrgPageId` (`trgCore/trgRouting`), trigger `EntryPopup`, or jump directly to the target page (`Open Support Page`).
  - **Runtime & `App.Config` Control:** Live backend runtime telemetry (`GET /api/health` -> `Express Node.js` / `Cloudflare Pages Functions` + `storageMode`) and persistent `PATCH /api/config` form (`autoTrgRouting`, `autoTrgRoutingDelayMs`, `popup.enabled`, `popup.autoShowOnEntry`, `popup.autoShowDelayMs`, and active entry/target defaults).
  - **Mockup Chat Profiles:** Switch `Profile Source Mode` (`auto` / `builtin` / `default`) and `Profile Scope` (`direct` / `all`), run `Shuffle Profiles` or `Reset Default` via `POST /api/chats/profiles` (with client-side offline built-in fallback), and view live `Active Source` status.
  - **Follow-Up Tasks:** Add tasks (with optional linked conversation), filter (`All Tasks`, `Pending`, `In Progress`, `Done`), cycle status (`PATCH /api/workspace/tasks/:id`), and jump to linked chats (`Open Chat`).

---

## 2. Entry Runner & Popup (`src/runner/`)
- `entryRouting.tsx`:
  - Exports `ACTIVE_ENTRY_PAGE_ID = 'facebook-messenger'` (sourced from `GLOBAL_APP_CONFIG.routing.activeEntryPageId`).
  - Exports `ENTRY_PAGE_REGISTRY`, `ENTRY_PAGE_LIST`, `resolveEntryPageId(requestedId)`, `getEntryPageMeta(entryPageId)`, and `<EntryPageRenderer />`.
- `entryPopup.tsx`:
  - `buildEntryPopupConfig({ entryPageId, sourceTrigger, requestedTrgPageId, popupConfig, routingConfig })`: Computes dialog copy, default target `TrgPageId`, and enabled footer actions (`showTargetSelector`, `showWorkspaceShortcut`).
  - `<EntryPopup />`: Renders `role="dialog"` overlay with Destination Target Page dropdown, `"Cancel"`, `"Workspace"` shortcut, and `"Continue"` button invoking `onContinue(selectedTrgId)` -> renders target via `TrgPageRenderer`.

---

## 3. Target Controller (`src/trgCore/`) & Target Pages (`src/trgpages/`)
- `src/trgCore/trgRouting.ts`:
  - Exports `ACTIVE_TRG_PAGE_ID = 'windows-light'` and `TRG_PAGE_REGISTRY` for `'support-help'`, `'support-privacy'`, `'support-account'`, and `'windows-light'`.
  - `resolveTargetPage(requestedId, fallbackId)`: Returns `TrgPageConfig` with safe fallback to `ACTIVE_TRG_PAGE_ID`.
  - `resolveTargetByTrigger(sourceTrigger, routingConfig)`: Routes `'privacy-support'` -> `'support-privacy'`, `'account-help'` -> `'support-account'`, `'instagram-support'` -> `'support-help'`, `'manual'` -> `'windows-light'`.
- `src/trgCore/TrgPageRenderer.tsx`:
  - Switches on `trgConfig.componentPageId` to mount either `<WindowsLightPage />` (`WINDOWS_LIGHT_TRG_PAGE_ID = 'windows-light-page'`) or `<SupportPage />` (`SUPPORT_TRG_PAGE_ID = 'support-center'`).
- `src/trgpages/SupportPage.tsx`:
  - Displays Support Center header (`Back to Entry`, `Workspace Tasks`), target variant switcher (`General Support`, `Privacy & Safety`, `Account Diagnostics`), 3 context-aware help topic cards, and a **Submit a Support Request** form whose tickets save to Workspace Tasks via `onSubmitTicket` -> `POST /api/workspace/tasks`.
- `src/trgpages/windowsLight.tsx`:
  - Full-viewport light mockup target view (`WINDOWS_LIGHT_TRG_PAGE_ID`) with fixed responsive `<img data-bg-layer="windows-light">` background (auto-discovering `/src/globalAsset/trgpages/windowsLight/{,photos/}bg.<ext>` via `resolveWindowsLightBackground()` with remote fallback), compact stacked `TopBannerTrgPopup` & `MainDialogTrgPopup`, `FloatingCardNoticeModel`, and `BottomBarNoticeModel` (`Back` / `Workspace` / `Reopen All`).

---

## 4. Centralized Page Media Assets (`src/globalAsset/`)
- Structure maps each view cleanly by page name and media type (`photos/`, `videos/`, `audio/`):
  - `src/globalAsset/entryPages/ChatsPage/{photos,videos,audio}` (includes `photos/logo.webp` & `photos/avatars/girl-{01..12}.jpg`)
  - `src/globalAsset/entryPages/InstagramEntryPage/{photos,videos,audio}`
  - `src/globalAsset/entryPages/WorkspacePage/{photos,videos,audio}`
  - `src/globalAsset/trgpages/SupportPage/{photos,videos,audio}`
  - `src/globalAsset/trgpages/windowsLight/{photos,videos,audio}` (supports optional local `bg.<ext>` override)
- `src/globalAsset/index.ts` exports `GLOBAL_ASSET_REGISTRY`, `CHATS_LOCAL_AVATAR_POOL`, `getChatsAvatarPool()`, `getPageAssets(scope, pageName)`, and `getPageAssetMediaPath(scope, pageName, mediaType, fileName?)`.
