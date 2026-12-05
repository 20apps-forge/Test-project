# Entry Pages, Runner, Target Controller & Target Support Pages

## 1. Provider Entry Pages (`src/pages/entry/` & `src/entryPages/`)
Replaced legacy `src/pages/` so read-only entry surfaces are isolated by provider ID (all runtime config, profile, chat, message, task, and rollback controls live in the decoupled standalone `admin/` Control Center V2 via `/api/admin/*`):
- `ChatsPage.tsx` (`CHATS_ENTRY_PAGE_ID = 'facebook-messenger'`): Composes `ChatSidebar`, `ChatArea`, `ChatInfoPanel`, and timed `ChatsEntryPopup` using optional `pageConfig?: ChatsPageConfig` (defaulting 1:1 to `CHATS_PAGE_CONFIG`), and syncs `<link rel="icon">` to `src/globalAsset/entryPages/ChatsPage/photos/logo.webp` on mount.
- `InstagramEntryPage.tsx` (`INSTAGRAM_ENTRY_PAGE_ID = 'instagram-direct'`): Compact read-only Direct inbox & messaging thread interface template accepting optional `pageConfig?: InstagramPageConfig` (`INSTAGRAM_PAGE_CONFIG` fallback), sharing backend `chats`, `threadsByChatId`, mobile `Back to chats`, and `"Support"` / `"Support Center"` navigation (`onOpenEntryPopup('instagram-support')`).

---

## 2. Entry Runner & Popup (`src/runner/`)
- `entryRouting.tsx`:
  - Exports `ACTIVE_ENTRY_PAGE_ID = 'facebook-messenger'` (sourced from `GLOBAL_APP_CONFIG.routing.activeEntryPageId`).
  - Exports `ENTRY_PAGE_REGISTRY`, `ENTRY_PAGE_LIST`, `resolveEntryPageId(requestedId)`, `getEntryPageMeta(entryPageId)`, `resolveEntryComponent(...)`, and `<EntryPageRenderer />` (forwarding optional `pagesConfig` slices to `ChatsPage` and `InstagramEntryPage`).
- `entryPopup.tsx`:
  - `buildEntryPopupConfig({ entryPageId, sourceTrigger, requestedTrgPageId, popupConfig, routingConfig })`: Computes dialog copy, default target `TrgPageId`, and enabled footer actions (`showTargetSelector`).
  - `<EntryPopup />`: Renders `role="dialog"` overlay with Destination Target Page dropdown, `"Cancel"`, and `"Continue"` button invoking `onContinue(selectedTrgId)` -> renders target via `TrgPageRenderer`.

---

## 3. Target Controller (`src/trgCore/`) & Target Pages (`src/trgpages/`)
- `src/trgCore/trgRouting.ts`:
  - Exports `ACTIVE_TRG_PAGE_ID = 'windows-light'` and `TRG_PAGE_REGISTRY` for `'support-help'`, `'support-privacy'`, `'support-account'`, and `'windows-light'`.
  - `resolveTargetPage(requestedId, fallbackId)`: Returns `TrgPageConfig` with safe fallback to `ACTIVE_TRG_PAGE_ID`.
  - `resolveTargetByTrigger(sourceTrigger, routingConfig)`: Routes `'privacy-support'` -> `'support-privacy'`, `'account-help'` -> `'support-account'`, `'instagram-support'` -> `'support-help'`, `'manual'` -> `'windows-light'`.
- `src/trgCore/TrgPageRenderer.tsx`:
  - Switches on `trgConfig.componentPageId` to mount either `<WindowsLightPage />` (`WINDOWS_LIGHT_TRG_PAGE_ID = 'windows-light-page'`) or `<SupportPage />` (`SUPPORT_TRG_PAGE_ID = 'support-center'`), forwarding optional `pagesConfig` slices.
- `src/trgpages/SupportPage.tsx` (`src/pages/trg/SupportPage/Page.tsx`):
  - Displays read-only Support Center header and 3 context-aware help topic cards (driven by `pageConfig?: SupportPageConfig` defaulting 1:1 to `SUPPORT_PAGE_CONFIG`) with zero back or cross-page navigation buttons.
- `src/trgpages/windowsLight.tsx` (`src/pages/trg/windowsLight/Page.tsx`):
  - Full-viewport light mockup target view (`WINDOWS_LIGHT_TRG_PAGE_ID`, driven optionally by `pageConfig?: WindowsLightPageConfig` defaulting 1:1 to `WINDOWS_LIGHT_PAGE_CONFIG`) that syncs `<link rel="icon">` to `src/globalAsset/trgpages/windowsLight/photos/icon.svg` on mount (restoring on unmount), loads `<img data-bg-layer="windows-light">` from `src/globalAsset/trgpages/windowsLight/photos/bg.png` (`data-bg-source="globalAsset-builtin"` via `resolveWindowsLightBackground()`), and renders compact stacked `TopBannerTrgPopup` & `MainDialogTrgPopup`, `FloatingCardNoticeModel`, and read-only `BottomBarNoticeModel` (zero back or cross-page routing buttons) with all icons loaded from `GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.photos`.

---

## 4. Centralized Page Media Assets (`src/globalAsset/`)
- Structure maps each view cleanly by page name and media type (`photos/`, `videos/`, `audio/`):
  - `src/globalAsset/entryPages/ChatsPage/{photos,videos,audio}` (includes `photos/logo.webp` & `photos/avatars/girl-{01..12}.jpg`)
  - `src/globalAsset/entryPages/InstagramEntryPage/{photos,videos,audio}`
  - `src/globalAsset/trgpages/SupportPage/{photos,videos,audio}`
  - `src/globalAsset/trgpages/windowsLight/{photos,videos,audio}` (includes `photos/{bg.png,logo.png,icon.svg,device.svg,shield.svg,lock.svg,close.svg,reopen.svg}`)
- `src/globalAsset/index.ts` exports `GLOBAL_ASSET_REGISTRY`, `CHATS_LOCAL_AVATAR_POOL`, `getChatsAvatarPool()`, `getPageAssets(scope, pageName)`, and `getPageAssetMediaPath(scope, pageName, mediaType, fileName?)`.
