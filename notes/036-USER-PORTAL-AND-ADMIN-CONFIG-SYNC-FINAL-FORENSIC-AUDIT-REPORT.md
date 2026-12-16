# 036 — User Portal & Admin Portal Config Sync Final Forensic Audit Report

- **Audit Date:** `2026-12-16`
- **Scope:** Full 1:1 forensic cross-check between **User Portal** (`src/App.tsx`, `src/App.Config.ts`, `src/runner/*`, `src/trgCore/*`, all 4 pages under `src/pages/**` & `src/components/**`), **Admin Control Center V2** (`admin/src/**`), and **Backend API Engine** (`src/core/apiEngine.ts`, `/api/config`, `/api/admin/*`).
- **Verification Method:** 100% direct source-code line audit + live HTTP schema/config parity verification (`http://localhost:3000`) + live headless Chromium Playwright (`playwright-cli`) end-to-end mutation & rendering tests across desktop (`1440×900`) and mobile (`390×844`).
- **Code Modified in This Turn:** **None** (strictly audit & report only; all live test mutations were restored cleanly via `POST /api/admin/config/reset`).

---

## 1. Executive Verdict

| Audit Pillar | Result | Live / Source Proof Summary |
| :--- | :---: | :--- |
| **Schema ↔ Admin ↔ Public Config Parity** | **PASS (105 / 105)** | `GET /api/admin/schema` (`defaultGlobalConfig`), `GET /api/admin/config`, and `GET /api/config` share all **105 leaf keys** (`onlyInSchema: []`, `onlyInAdmin: []`, `adminVsPubDiff: []`). |
| **Per-Page Manifest ↔ Config ↔ Admin Form Match** | **PASS (4 / 4 pages)** | `ChatsPage` (`24` keys), `InstagramEntryPage` (`18` keys), `SupportPage` (`3` keys), and `windowsLight` (`30` keys) match 1:1 across `page.manifest.json`, `page.config.tsx`, `App.Config.ts`, `pages.manifest.gen.ts`, and `admin/src/components/ConfigSection.tsx`. |
| **Live End-to-End Admin → User Portal Rendering** | **PASS (All 4 pages)** | Live Playwright verified `site.appName`, `ChatsPage` (`sidebar.title`, `topNav.searchPlaceholder`, `entryPopup.brandTitle`), `InstagramEntryPage` (`inbox.title`, `inbox.searchPlaceholder`, `thread.supportCenterLabel`, `entryPopup.brandTitle`), `SupportPage` (`header.sectionPrefix`, `overview.topicsHeading`), `windowsLight` (`topBannerPopup.title`, `mainDialogPopup.headline`, `floatingCardNotice.brandName`, `bottomBarNotice.noticeText`), and `LiveDataSection` Chat #1 rename all reflect live on User Portal with `0` console errors. |
| **Compact UI & Responsive Discipline** | **PASS** | Admin V2 enforces `--radius: 0rem`, zero box-shadows, `rounded-none` across all `13` UI primitives (`admin/src/components/`), Segoe UI system fallback stack, dark/light themes, and `0px` horizontal overflow at `1440×900` & `390×844` on Admin and all 4 User Portal routes. |
| **Real Sync / Control Edge-Case Bugs Found** | **9 Real Bugs (`SYNC-01`–`SYNC-09`) + 1 Static Surface Boundary (`SYNC-10`)** | `1 High`, `5 Medium`, `3 Low` real runtime/UX sync defects + `1` documented static-surface boundary (`SupportPage` static route topics, Admin-only tasks). |

---

## 2. Complete 1:1 Config Key & Sync Coverage Matrix (105 Leaf Keys)

Live HTTP verification command confirmed:
```text
LEAF_KEY_COUNTS: { schemaDefault: 105, adminCfg: 105, pubCfg: 105 }
ONLY_IN_SCHEMA: []
ONLY_IN_ADMIN: []
ADMIN_VS_PUB_DIFF: []
PAGE_PARITY[facebook-messenger]: { count: 24, exactMatch: true }
PAGE_PARITY[instagram-direct]:   { count: 18, exactMatch: true }
PAGE_PARITY[support-center]:     { count: 3,  exactMatch: true }
PAGE_PARITY[windows-light-page]: { count: 30, exactMatch: true }
```

### 2.1 Global Config (`30` Leaf Keys)

| Section | Key(s) | Count | Admin Control Location | User Portal Consumer (`file:line`) | Sync Status |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `schemaVersion` | `schemaVersion` | 1 | Read-only (stripped in `JsonInspectorSection.tsx:16-22`) | `src/App.Config.ts` schema migration | **OK (Read-only)** |
| `site` | `appName` | 1 | `Global App Config` (`admin/src/App.tsx:690-700`) | `src/App.tsx:465-469` (`document.title`) | **PASS (Live verified: `document.title = "AuditSyncApp"`)** |
| `site` | `defaultChatId` | 1 | `Chat & Profile Defaults` (`admin/src/App.tsx:746-770`) | `src/App.tsx:262-274` (`SELECT_CHAT` if ID exists) | **PARTIAL (`SYNC-09`: accepts non-existent ID like `999`)** |
| `routing` | `defaultView`, `activeEntryPageId`, `activeTrgPageId`, `allowUrlOverride`, `autoTrgRouting`, `autoTrgRoutingDelayMs` | 6 | `Global App Config` (`admin/src/App.tsx:701-715`) | `src/App.tsx:246-280, 495-520` | **PARTIAL (`SYNC-03`: timed popup Accept ignores `activeTrgPageId` if `triggerTargetMap.manual` is set)** |
| `routing.triggerTargetMap` | `privacy-support`, `account-help`, `instagram-support`, `manual` | 4 | `Global App Config` (`ConfigSection.tsx:257-325` key/value dropdowns) | `src/App.tsx:580-600, 676-683` (`resolveTargetByTrigger`) | **PASS (overrides `activeTrgPageId` by trigger)** |
| `popup` (active) | `enabled` | 1 | `Global App Config` (`admin/src/App.tsx:716-735`) | `src/App.tsx:588, 665` (manual `<EntryPopup />` only) | **BUG (`SYNC-01`: does NOT disable per-page timed Entry Popups!)** |
| `popup` (active) | `continueLabel`, `cancelLabel`, `showTargetSelector`, `lockPopup`, `closeOnBackdropClick`, `backdropBlur`, `showCloseIcon`, `showIgnoreButton`, `allowEscapeClose`, `showOncePerSession` | 10 | `Global App Config` (`admin/src/App.tsx:716-735`) | `src/runner/entryPopup.tsx:47-240`, `ChatsPage/Page.tsx:70-185`, `InstagramEntryPage/Page.tsx:72-145`, `windowsLight/Page.tsx:358-420` | **PARTIAL (`SYNC-08`: `cancelLabel` only affects `<EntryPopup />`; `windowsLight` top/floating cards skip `allowEscapeClose`)** |
| `popup` (legacy) | `autoShowOnEntry`, `autoShowDelayMs` | 2 | Hidden from `Global App Config` form; editable only in `JsonInspectorSection` / API | **NONE (always shadowed by per-page `entryPopup.*`)** | **DEAD / LEGACY (`SYNC-07`)** |
| `profiles` | `defaultMode`, `defaultScope`, `randomizeOnReload`, `apiTimeoutMs` | 4 | `Chat & Profile Defaults` (`admin/src/App.tsx:746-770`) | `src/App.tsx:283-357`, `src/core/apiEngine.ts:889-906, 1046-1065` | **PARTIAL (`SYNC-04`, `SYNC-05`)** |

### 2.2 User Portal Per-Page Configs (`75` Leaf Keys = `71` Editable + `4` Read-Only `pageId`)

| Page Folder (Admin Sidebar Name) | `pageId` | Editable Keys | Sections & Consumers | Live Sync Status |
| :--- | :--- | :---: | :--- | :--- |
| **`ChatsPage`** (Entry) | `facebook-messenger` | **23** | `entryPopup` (8: `Page.tsx:173-177,295`, `entryPopup.tsx:73-108`), `topNav` (2: `TopNav.tsx:66-67,114-118`), `sidebar` (4: `ChatSidebar.tsx:43,50-51,71,79`), `chatArea` (4: `ChatArea.tsx:70,152-153,178,205`), `infoPanel` (5: `ChatInfoPanel.tsx:70,77,108,171,183`) | **22/23 PASS**, **1 BUG (`SYNC-02`: `topNav.notificationsLabel` ignored when unread > 0)** |
| **`InstagramEntryPage`** (Entry) | `instagram-direct` | **17** | `entryPopup` (8: `Page.tsx:130-133,439`, `entryPopup.tsx:67-101`), `inbox` (5: `Page.tsx:208,222,231-232,254,261`), `thread` (4: `Page.tsx:347-348,361,398-399,433`) | **17/17 PASS** (live verified in Chromium) |
| **`SupportPage`** (Target) | `support-center` | **2** | `header.sectionPrefix` (`Page.tsx:54`), `overview.topicsHeading` (`Page.tsx:74`) | **2/2 PASS** (note `SYNC-10`: route topics/titles are static in `trgRouting.ts`) |
| **`windowsLight`** (Target) | `windows-light-page` | **29** | `topBannerPopup` (5: `Page.tsx:38-41,358-364`, `trgPopup.tsx:72-98`), `mainDialogPopup` (15: `Page.tsx:42-54,300-310,365-380`, `trgPopup.tsx:180-303`), `floatingCardNotice` (4: `Page.tsx:55-58,408-413`, `NoticeModels.tsx:58-86`), `bottomBarNotice` (2: `NoticeModels.tsx:117-125`), `emptyState` (3: `Page.tsx:59-62,294-298,385,401`) | **29/29 PASS** (live verified in Chromium; note `bottomBarNotice` has no `enabled` key) |

---

## 3. Verified Sync & Control Bugs (`SYNC-01` – `SYNC-10`)

### `SYNC-01` [HIGH] — Global `popup.enabled = false` Does NOT Disable Entry Page Timed Popups
- **Files & Lines:**
  - `src/pages/entry/ChatsPage/Page.tsx:71`
  - `src/pages/entry/InstagramEntryPage/Page.tsx:74`
- **Code Proof:**
  ```ts
  // src/pages/entry/ChatsPage/Page.tsx:70-72
  const entryPopup = pageConfig.entryPopup;
  const enabled = entryPopup?.enabled ?? popupConfig.enabled;
  ```
  ```ts
  // src/pages/entry/InstagramEntryPage/Page.tsx:73-75
  const entryPopup = pageConfig.entryPopup;
  const enabled = entryPopup?.enabled ?? popupConfig.enabled;
  ```
- **Root Cause:** `resolveChatsPageConfig` and `resolveInstagramPageConfig` always populate `pageConfig.entryPopup.enabled` with a boolean (`true` by default). Using `??` means `popupConfig.enabled === false` is NEVER consulted as a master switch — it only disables manual click `<EntryPopup />` (`src/App.tsx:588, 665`).
- **Live Chromium Proof:** After `PATCH /api/admin/config { popup: { enabled: false } }`:
  - `/` (`ChatsPage`): `timedPopupShownDespiteGlobalDisabled: true` (`AUDIT_FB_POPUP` rendered!)
  - `/?entry=instagram-direct` (`InstagramEntryPage`): `timedPopupShownDespiteGlobalDisabled: true` (`AUDIT_IG_POPUP` rendered!)
- **Expected Fix:** Treat `popupConfig.enabled` as a global master gate (`const enabled = popupConfig.enabled && (entryPopup?.enabled ?? true);`) so turning off Global `popup.enabled` cleanly disables ALL popups across Entry Pages, while per-page `entryPopup.enabled` controls individual pages when global popups are enabled.

---

### `SYNC-02` [MEDIUM] — `ChatsPage` `topNav.notificationsLabel` Ignored Whenever Any Chat Is Unread
- **File & Lines:** `src/components/entryPages/ChatsPage/layout/TopNav.tsx:114-118`
- **Code Proof:**
  ```tsx
  aria-label={
    notificationsCount > 0
      ? `Notifications, ${notificationsCount} unread`
      : config.notificationsLabel
  }
  ```
- **Root Cause:** Default `CHAT_LIST` contains 5 unread chats (`notificationsCount === 5`), so the hardcoded English string `` `Notifications, ${notificationsCount} unread` `` overrides `config.notificationsLabel` on initial load and whenever unread chats exist.
- **Live Chromium Proof:** After patching `pages['facebook-messenger'].topNav.notificationsLabel = "AUDIT_ALERTS"`, live DOM returned:
  ```json
  { "notifAriaLabel": "Notifications, 5 unread" }
  ```
- **Expected Fix:** Interpolate `${config.notificationsLabel}, ${notificationsCount} unread` when `notificationsCount > 0`.

---

### `SYNC-03` [MEDIUM] — Timed Entry Popup `Accept` Bypasses `routing.activeTrgPageId` via Hardcoded `'manual'` Trigger
- **Files & Lines:**
  - `src/App.tsx:676-683`
  - `src/App.Config.ts:190` (`triggerTargetMap.manual: 'windows-light'`)
  - `src/pages/entry/InstagramEntryPage/Page.tsx:186` (standalone fallback uses `'instagram-support'` instead of `'manual'`)
- **Code Proof:**
  ```tsx
  // src/App.tsx:676-683
  onAcceptTimedEntryPopup={() => {
    hasAutoRoutedRef.current = true;
    dispatch({
      type: 'SET_TRG_PAGE',
      trgPageId: resolveTargetByTrigger('manual', appConfig.routing),
    });
    dispatch({ type: 'SET_VIEW', view: 'support' });
  }}
  ```
- **Root Cause:** Because `triggerTargetMap.manual` is pre-populated with `'windows-light'`, changing **Global App Config -> `activeTrgPageId`** to `'support-help'` updates `Auto Target Routing` (`src/App.tsx:502`), **but** clicking `Accept` on the timed Entry Popup still routes to `'windows-light'` unless the admin also manually edits `triggerTargetMap.manual`.
- **Live Chromium Proof:** With `routing.activeTrgPageId = "support-help"`, clicking `Accept` on `ChatsEntryPopup` navigated to:
  ```json
  {
    "landedOnWindowsLight": true,
    "landedOnSupportCenter": false,
    "url": "http://localhost:3000/?view=support&trg=windows-light"
  }
  ```
- **Expected Fix:** Either route timed Entry Popup `Accept` directly to `appConfig.routing.activeTrgPageId` (or add a dedicated clear option/sync note when `triggerTargetMap.manual` differs from `activeTrgPageId`), and align `InstagramEntryPage` standalone fallback with `App.tsx`.

---

### `SYNC-04` [MEDIUM] — `profiles.randomizeOnReload = true` Silently Overwrites Admin `LiveDataSection` Chat Renames & Seeded Profiles on Reload
- **Files & Lines:**
  - `src/App.tsx:283-336`
  - `admin/src/components/LiveDataSection.tsx:335-535`
- **Code Proof:**
  ```ts
  // src/App.tsx:283-286, 330-336
  const shouldRandomizeOnBoot =
    isInitialBoot &&
    hydratedConfig.profiles.randomizeOnReload &&
    hydratedConfig.profiles.defaultMode !== 'default';
  // ...
  const randomizedChats = applyProfilesToChats(hydratedChats, identities, scope, CHAT_LIST);
  dispatch({ type: 'SET_CHATS', chats: randomizedChats });
  ```
- **Live Chromium Proof:**
  - When `randomizeOnReload = false` (factory default): renaming Chat #1 to `"AUDIT_RENAMED_CHAT_1"` via `PATCH /api/admin/chats/1` -> User Portal `/` rendered `hasAdminRenamedChat1_whenRandomizeFalse: true`.
  - When `randomizeOnReload = true`: renaming Chat #1 to `"AUDIT_RENAMED_UNDER_RANDOMIZE"` -> User Portal `/` immediately overwrote it on load (`hasAdminRenamedChat1_whenRandomizeTrue: false`), while `LiveDataSection` shows **no notice** explaining that `randomizeOnReload` is active and overriding persisted chat names.
- **Expected Fix:** Display a compact inline notice badge/banner in `LiveDataSection` whenever `draftConfig.profiles.randomizeOnReload === true && defaultMode !== 'default'` (and optionally allow quick toggle or preserve manually renamed chats).

---

### `SYNC-05` [MEDIUM] — Partial `PATCH /api/admin/config` Setting `{ profiles: { randomizeOnReload: false } }` Skips Server Profile Transform
- **File & Lines:** `src/core/apiEngine.ts:1046-1065`
- **Code Proof:**
  ```ts
  if (patchedProfiles) {
    hasAppliedInitialConfiguredProfiles = true;
    if (
      !appConfig.profiles.randomizeOnReload &&
      (patchedProfiles.defaultMode !== undefined ||
        patchedProfiles.defaultScope !== undefined)
    ) {
      const transformed = await applyProfileTransform(...);
      chats = transformed.nextChats;
      profileConfig = transformed.nextProfileConfig;
    } else if (patchedProfiles.randomizeOnReload === true) {
      chats = restoreDefaultChatProfiles(chats, CHAT_LIST);
      profileConfig = createDefaultProfileConfig();
    }
  }
  ```
- **Live HTTP Proof:**
  1. `PATCH /api/admin/config { "profiles": { "randomizeOnReload": true } }` -> `{"randomizeOnReload":true,"defaultMode":"auto","serverProfileMode":"default","chat1Name":"Hesham Qarawi"}`
  2. `PATCH /api/admin/config { "profiles": { "randomizeOnReload": false } }` -> `{"randomizeOnReload":false,"defaultMode":"auto","serverProfileMode":"default","chat1Name":"Hesham Qarawi"}`
- **Root Cause:** The condition requires `patchedProfiles.defaultMode !== undefined || patchedProfiles.defaultScope !== undefined`, omitting `patchedProfiles.randomizeOnReload === false`! (Admin UI form masks this by sending the full `profiles` object, but direct API / JSON Inspector partial patches leave server `chats` stuck in `'default'` baseline mode.)
- **Expected Fix:** Include `patchedProfiles.randomizeOnReload === false` in the `if` condition (`!appConfig.profiles.randomizeOnReload && (patchedProfiles.defaultMode !== undefined || patchedProfiles.defaultScope !== undefined || patchedProfiles.randomizeOnReload === false)`), and also prefetch random users when `randomizeOnReload === false && prevConfig.profiles.randomizeOnReload === true && nextMode === 'auto'`.

---

### `SYNC-06` [MEDIUM] — `LivePreviewPane` Always Loads Root `/` Regardless of Active Admin Page Section
- **File & Lines:** `admin/src/components/LivePreviewPane.tsx:53`
- **Code Proof:**
  ```ts
  const previewUrl = `${base}/?_preview_ts=${previewNonce}`;
  ```
- **Impact:** When an Admin opens **Entry Pages -> `InstagramEntryPage`**, **Target Pages -> `SupportPage`**, or **Target Pages -> `windowsLight`** while Global routing defaults to `facebook-messenger` + `chats`, opening **Live Preview** still loads `/` (`ChatsPage`). There is no page-aware URL routing (e.g., `/?entry=instagram-direct`, `/?view=support&trg=support-help`, `/?view=support&trg=windows-light`) or compact preview route selector in `LivePreviewPane`.
- **Expected Fix:** Auto-target `previewUrl` based on the active Admin page section (with a compact dropdown to switch between `Active Global Route` and specific installed Entry/Target page routes).

---

### `SYNC-07` [LOW] — Legacy `popup.autoShowOnEntry` & `popup.autoShowDelayMs` Remain Writable Dead Keys in Schema & JSON Inspector
- **Files & Lines:**
  - `src/App.Config.ts:195-196, 864-873`
  - `admin/src/App.tsx:716-735` (hidden from form)
  - `admin/src/components/JsonInspectorSection.tsx:34-37` (exposed in raw JSON)
- **Live HTTP Proof:** `PATCH /api/admin/config { "popup": { "autoShowDelayMs": 9999, "autoShowOnEntry": false } }` returned `200 OK`, persisted to DB, and had **zero runtime effect** on `ChatsPage` or `InstagramEntryPage` (both always resolve their own `pageConfig.entryPopup.{autoShowOnEntry, autoShowDelayMs}`).
- **Expected Fix:** Either remove/deprecate them cleanly from `JsonInspectorSection`/schema or clearly document/migrate legacy writes onto active Entry Pages if backward compatibility is needed.

---

### `SYNC-08` [LOW] — Global Popup Control Scope Gaps (`popup.cancelLabel`, `windowsLight` `allowEscapeClose` & `bottomBarNotice.enabled`)
- **Files & Lines:**
  - `src/runner/entryPopup.tsx:64-65, 228` (`popupSettings.cancelLabel` only used in `<EntryPopup />`)
  - `src/pages/trg/windowsLight/Page.tsx:358-420` (`TopBannerTrgPopup` & `FloatingCardNoticeModel` do not bind `allowEscapeClose`; `BottomBarNoticeModel` hardcodes `isOpen={true}` with no `enabled` config key)
- **Impact:**
  1. Editing `Global App Config -> popup.cancelLabel` has no effect on timed `ChatsEntryPopup`, `InstagramEntryPopup`, or `windowsLight` `MainDialogTrgPopup` (which each use per-page `ignoreLabel`/`denyLabel`).
  2. In `windowsLight`, `TopBannerTrgPopup`, `FloatingCardNoticeModel`, and `BottomBarNoticeModel` cannot be dismissed via `Escape`, and `BottomBarNoticeModel` cannot be toggled off via Admin config (unlike the other 3 `windowsLight` popups/notices).

---

### `SYNC-09` [LOW] — `site.defaultChatId` Accepts Non-Existent Chat IDs (`200 OK`) Without Validation
- **Files & Lines:**
  - `src/App.Config.ts:705-712` (validates `>= 1` only)
  - `admin/src/components/ConfigSection.tsx:114-120` (`min={1}` number input instead of chat dropdown)
  - `src/App.tsx:265` (silently ignores unknown IDs)
- **Live HTTP Proof:** `PATCH /api/admin/config { "site": { "defaultChatId": 999 } }` returned `200 OK`, even though only chats `1–12` exist.
- **Expected Fix:** Render `site.defaultChatId` as a compact `<Select>` populated from live `chats` in Admin UI (`Chat & Profile Defaults`) and validate against existing `chats` in `apiEngine.ts`.

---

### `SYNC-10` [INFO / STATIC BOUNDARY] — Intentionally Static / Non-Admin-Editable Surfaces
Confirmed directly in source code (not broken sync, but important scope boundaries):
1. **`SupportPage` Route Content (`src/trgCore/trgRouting.ts:33-120`):** Route `title`, `subtitle`, `category`, `responseEta`, and `topics[]` for `support-help`, `support-privacy`, and `support-account` are static TypeScript constants in `BUILTIN_TRG_ROUTE_METADATA`. Admin Panel only configures `header.sectionPrefix` and `overview.topicsHeading`.
2. **`LiveDataSection` Admin Tasks (`admin/src/components/LiveDataSection.tsx:667-916`):** Persisted in backend `/api/admin/tasks` for Admin workflow tracking only; intentionally not rendered on the read-only User Portal.
3. **Read-Only Public Decorative UI:** `ChatsPage` `TopNav` navigation icons (`Home`, `Video`, `Marketplace`, `Groups`, `Gaming`), `ChatArea` call/composer action triggers (route to popup/support), and `windowsLight` DemoDesk mockup are read-only / trigger-only by architectural contract (`AGENTS.md` Rule 1).

---

## 4. Live Browser & Compactness Audit Results (`2026-12-16`)

Executed against live `http://localhost:3000` via headless Chromium (`playwright-cli`):
- **Admin Control Center V2 (`/admin/`):**
  - Desktop `1440×900`: `overflowX: false`, `--radius: 0rem`, font starts with `"Segoe UI", "Segoe UI Web", system-ui, -apple-system, "Helvetica Neue"`, `0` box-shadows, `0` non-zero border-radius classes across all `admin/src/components/**/*.tsx`.
  - Mobile `390×844`: `scrollWidth: 390, clientWidth: 390, overflowX: false`.
- **All 4 User Portal Pages (`1440×900` & `390×844`):**
  - `/` (`ChatsPage`): `overflowX: false` (desktop & `390×844`), live Admin edits verified (`document.title`, `sidebar.title`, `topNav.searchPlaceholder`, `entryPopup.brandTitle`, Chat #1 rename).
  - `/?entry=instagram-direct` (`InstagramEntryPage`): `overflowX: false` (desktop & `390×844`), live Admin edits verified (`inbox.title`, `inbox.searchPlaceholder`, `thread.supportCenterLabel`, `entryPopup.brandTitle`).
  - `/?view=support&trg=support-help` (`SupportPage`): `overflowX: false` (desktop & `390×844`), live Admin edits verified (`header.sectionPrefix`, `overview.topicsHeading`).
  - `/?view=support&trg=windows-light` (`windowsLight`): `overflowX: false` (desktop & `390×844`), live Admin edits verified (`topBannerPopup.title`, `mainDialogPopup.headline`, `floatingCardNotice.brandName`, `bottomBarNotice.noticeText`).
- **Browser Console Errors Across Entire Audit Run:** `0` errors, `0` warnings.
- **Post-Audit Reset:** Verified `POST /api/admin/config/reset` restored factory state (`appName: "Messenger Clone"`, `activeEntry: "facebook-messenger"`, `activeTrg: "windows-light"`, `popupEnabled: true`, `randomizeOnReload: false`).

---

## 5. Recommended Focused Fix Phases (For Next Approval)

If you want to resolve all **9 real sync/control defects (`SYNC-01`–`SYNC-09`)**, they group cleanly into **2 compact, zero-breakage phases**:

1. **Phase 01 — Core Config & Popup/Routing Sync Fixes (`SYNC-01`, `SYNC-02`, `SYNC-03`, `SYNC-05`, `SYNC-08`):**
   - Make global `popup.enabled` a true master gate for `ChatsPage` & `InstagramEntryPage` timed popups (`SYNC-01`).
   - Interpolate `config.notificationsLabel` in `ChatsPage/layout/TopNav.tsx` even when `notificationsCount > 0` (`SYNC-02`).
   - Align timed Entry Popup `Accept` routing with `routing.activeTrgPageId` (`SYNC-03`).
   - Fix partial `PATCH /api/admin/config { profiles: { randomizeOnReload: false } }` server profile transform in `apiEngine.ts` (`SYNC-05`).
   - Add `bottomBarNotice.enabled` toggle & consistent `Escape`/label handling in `windowsLight` (`SYNC-08`).
2. **Phase 02 — Admin UX & Validation Sync Polish (`SYNC-04`, `SYNC-06`, `SYNC-07`, `SYNC-09`):**
   - Make `LivePreviewPane` page-aware (auto-preview the active Admin page route with a compact route selector) (`SYNC-06`).
   - Show an inline notice in `LiveDataSection` when `profiles.randomizeOnReload` is `true` (`SYNC-04`).
   - Change `site.defaultChatId` to a live chat `<Select>` in Admin UI + validate existence in `apiEngine.ts` (`SYNC-09`).
   - Cleanly surface/hide legacy `popup.autoShowOnEntry`/`autoShowDelayMs` deprecation in schema/JSON Inspector (`SYNC-07`).
