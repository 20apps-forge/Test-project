# Entry Pages, Runner, Target Controller & Target Support Pages

## 1. Provider Entry Pages (`src/entryPages/`)
Replaced legacy `src/pages/` so entry surfaces are isolated by provider ID:
- `ChatsPage.tsx` (`CHATS_ENTRY_PAGE_ID = 'facebook-messenger'`): Composes `ChatSidebar`, `ChatArea`, and `ChatInfoPanel` as the default Facebook Messenger 3-column interface, and syncs `<link rel="icon">` to `src/globalAsset/entryPages/ChatsPage/photos/logo.webp` on mount.
- `InstagramEntryPage.tsx` (`INSTAGRAM_ENTRY_PAGE_ID = 'instagram-direct'`): Compact Direct inbox & messaging thread interface template sharing backend `chats`, `threadsByChatId`, composer handlers, mobile `Back to chats`, and `"Support"` / `"Support Center"` navigation (`onOpenEntryPopup('instagram-support')`).
- `WorkspacePage.tsx` (`WorkspacePage`): Non-modal **Task & Workspace Control** hub managing:
  - **Entry & Target Support Runner:** Select `activeEntryPageId` (`runner/entryRouting`) and `activeTrgPageId` (`trgCore/trgRouting`), trigger `EntryPopup`, or jump directly to `SupportPage`.
  - **Mockup Chat Profiles:** Switch `Profile Source Mode` (`auto` / `builtin` / `default`) and `Profile Scope` (`direct` / `all`), run `Shuffle Profiles` or `Reset Default` via `POST /api/chats/profiles` (with client-side offline built-in fallback), and view live `Active Source` status.
  - **Follow-Up Tasks:** Add tasks (with optional linked conversation), filter (`All Tasks`, `Pending`, `In Progress`, `Done`), cycle status (`PATCH /api/workspace/tasks/:id`), and jump to linked chats (`Open Chat`).

---

## 2. Entry Runner & Popup (`src/runner/`)
- `entryRouting.tsx`:
  - Exports `ACTIVE_ENTRY_PAGE_ID = 'facebook-messenger'` (single config switch to change default entry UI).
  - Exports `ENTRY_PAGE_REGISTRY`, `ENTRY_PAGE_LIST`, `resolveEntryPageId(requestedId)`, `getEntryPageMeta(entryPageId)`, and `<EntryPageRenderer />`.
- `entryPopup.tsx`:
  - `buildEntryPopupConfig({ entryPageId, sourceTrigger, requestedTrgPageId })`: Computes dialog copy, default target `TrgPageId`, and enabled footer actions (`showTargetSelector`, `showWorkspaceShortcut`).
  - `<EntryPopup />`: Renders `role="dialog"` overlay with Destination Support Page dropdown, `"Cancel"`, `"Workspace"` shortcut, and `"Continue"` button invoking `onContinue(selectedTrgId)` -> opens `trgpages/SupportPage`.

---

## 3. Target Controller (`src/trgCore/`) & Support Pages (`src/trgpages/`)
- `src/trgCore/trgRouting.ts`:
  - Exports `ACTIVE_TRG_PAGE_ID = 'support-help'` and `TRG_PAGE_REGISTRY` for `'support-help'`, `'support-privacy'`, and `'support-account'`.
  - `resolveTargetPage(requestedId)`: Returns `TrgPageConfig` with safe fallback to `ACTIVE_TRG_PAGE_ID`.
  - `resolveTargetByTrigger(sourceTrigger)`: Routes `'privacy-support'` -> `'support-privacy'`, `'account-help'` -> `'support-account'`, others -> `'support-help'`.
- `src/trgpages/SupportPage.tsx`:
  - Displays Support Center header (`Back to Entry`, `Workspace Tasks`), target variant switcher (`General Support`, `Privacy & Safety`, `Account Diagnostics`), 3 context-aware help topic cards, and a **Submit a Support Request** form whose tickets save to Workspace Tasks via `onSubmitTicket` -> `POST /api/workspace/tasks`.

---

## 4. Centralized Page Media Assets (`src/globalAsset/`)
- Structure maps each view cleanly by page name and media type (`photos/`, `videos/`, `audio/`):
  - `src/globalAsset/entryPages/ChatsPage/{photos,videos,audio}` (includes `photos/logo.webp`)
  - `src/globalAsset/entryPages/InstagramEntryPage/{photos,videos,audio}`
  - `src/globalAsset/entryPages/WorkspacePage/{photos,videos,audio}`
  - `src/globalAsset/trgpages/SupportPage/{photos,videos,audio}`
- `src/globalAsset/index.ts` exports `GLOBAL_ASSET_REGISTRY`, `getPageAssets(scope, pageName)`, and `getPageAssetMediaPath(scope, pageName, mediaType, fileName?)`.
