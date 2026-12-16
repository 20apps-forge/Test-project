# 002 — A–Z Phase Roadmap (`USER-PORTAL-AND-ADMIN-CONFIG-SYNC-UPDATE`)

- **Baseline Freeze:** `Baseline 63` (`notes/BASELINE/63_USER_PORTAL_ADMIN_CONFIG_SYNC_BASELINE_FREEZE.md`)
- **Total Phases:** **2** (Compact, ordered, zero-breakage, strictly Scope-Locked)
- **Total Findings Addressed:** **9 / 9** (`SYNC-01` – `SYNC-09`)

---

## Phase Overview Table

| Phase | Name | Scope IDs | Primary Layer | Status |
| :---: | :--- | :--- | :--- | :---: |
| **Phase 01** | Core Config, Popup & Routing Sync Hardening | `SYNC-01`, `SYNC-02`, `SYNC-03`, `SYNC-05`, `SYNC-08` | User Portal (`src/`) + Backend (`apiEngine.ts`) + `windowsLight` Manifest | **Pending** |
| **Phase 02** | Admin UX, Page-Aware Preview & Validation Sync | `SYNC-04`, `SYNC-06`, `SYNC-07`, `SYNC-09` | Admin V2 (`admin/src/`) + Backend (`apiEngine.ts`) | **Pending** |

---

## Phase 01 — Core Config, Popup & Routing Sync Hardening

### Objectives & Exact Deliverables
1. **`SYNC-01` (Master Popup Gate):**
   - Update `resolveTimedEntryPopupSettings` in `src/pages/entry/ChatsPage/Page.tsx` and `src/pages/entry/InstagramEntryPage/Page.tsx` so `enabled = popupConfig.enabled && (entryPopup?.enabled ?? true)`.
   - Guarantee that disabling Global `popup.enabled` cleanly turns off ALL popups (both manual `<EntryPopup />` and timed per-page Entry Popups).
2. **`SYNC-02` (`ChatsPage` Notifications Label Sync):**
   - Update `src/components/entryPages/ChatsPage/layout/TopNav.tsx:114-118` so unread badge ARIA label interpolates `${config.notificationsLabel}, ${notificationsCount} unread` instead of hardcoded `"Notifications"`.
3. **`SYNC-03` (Timed Entry Popup Accept → `activeTrgPageId` Sync):**
   - Update `onAcceptTimedEntryPopup` in `src/App.tsx:676-683` to dispatch `trgPageId: appConfig.routing.activeTrgPageId` so changing Global `activeTrgPageId` immediately governs timed Entry Popup Accept routing (while manual click triggers like `privacy-support`, `account-help`, `instagram-support`, `manual` still honor `triggerTargetMap`).
   - Align `InstagramEntryPage/Page.tsx:186` fallback comment/behavior cleanly.
4. **`SYNC-05` (Partial `profiles.randomizeOnReload = false` Server Sync):**
   - Update `src/core/apiEngine.ts:1048-1052` to trigger `applyProfileTransform` whenever `!appConfig.profiles.randomizeOnReload` AND (`patchedProfiles.defaultMode !== undefined || patchedProfiles.defaultScope !== undefined || patchedProfiles.randomizeOnReload === false`) AND `appConfig.profiles.defaultMode !== 'default'`.
   - Also update `apiEngine.ts:2094-2108` pre-lock randomuser prefetch condition so partial `{ profiles: { randomizeOnReload: false } }` prefetches when effective mode is `'auto'`.
5. **`SYNC-08` (`windowsLight` `bottomBarNotice.enabled` + `Escape` Consistency):**
   - Add `enabled: boolean` (default `true`) to `bottomBarNotice` in `src/pages/trg/windowsLight/page.manifest.json`, `src/components/trgpages/windowsLight/page.config.tsx` (switch `bottomBarNotice` merge from `mergeTextSection` to `mergeMixedSection`), and wire `isOpen={pageConfig.bottomBarNotice.enabled}` in `src/pages/trg/windowsLight/Page.tsx:417-420`.
   - Note: `validateWindowsLightPagePatch` in `src/App.Config.ts:1251-1258` ALREADY calls `validateMixedSectionPatch` against `WINDOWS_LIGHT_PAGE_CONFIG.bottomBarNotice` — so adding `enabled: true` to `WINDOWS_LIGHT_PAGE_CONFIG.bottomBarNotice` automatically enables full boolean validation in `App.Config.ts` and boolean `<Toggle>` rendering in Admin `ConfigSection.tsx`!
   - Wire `allowEscapeClose={dismissPolicy.allowEscapeClose}` into `TopBannerTrgPopup` (`trgPopup.tsx`) and `FloatingCardNoticeModel` (`NoticeModels.tsx`) via `windowsLight/Page.tsx` (dismissing top/floating notices on `Escape` only when `allowEscapeClose` is `true` and `MainDialogTrgPopup` is already closed, preserving predictable Escape order).
   - Run `npm run pages:sync` to regenerate `src/generated/pages.manifest.gen.ts` cleanly.

### Phase 01 Verification Gate
- `npm run pages:sync` succeeds cleanly.
- New/updated unit tests in `tests/` cover all 5 fixes (`SYNC-01`, `SYNC-02`, `SYNC-03`, `SYNC-05`, `SYNC-08`).
- `npm test`, `npm run lint`, `npm run build`, `npm run cf:build:all` all pass (`0` errors).
- Live Chromium Playwright test proves:
  - `popup.enabled = false` hides timed Entry Popups on `/` & `/?entry=instagram-direct`.
  - `topNav.notificationsLabel = "Custom Alerts"` yields `aria-label="Custom Alerts, 5 unread"`.
  - `routing.activeTrgPageId = "support-help"` + clicking Accept on timed popup lands on `SupportPage` (`?view=support&trg=support-help`).
  - Partial `PATCH { profiles: { randomizeOnReload: false } }` transforms server chats immediately (`serverProfileMode: "auto"`).
  - `windowsLight` `bottomBarNotice.enabled = false` hides the bottom bar live.
- Reset defaults cleanly via `POST /api/admin/config/reset`.
- Update `003-PHASE-COMPLETION-LOG.md`, `004-ERROR-HANDLING.md`, `005-ACTUAL-IMPLEMENTATION-STATUS.md`, and `MEMORY.md`.

---

## Phase 02 — Admin UX, Page-Aware Preview & Validation Sync

### Objectives & Exact Deliverables
1. **`SYNC-04` (`LiveDataSection` `randomizeOnReload` Visibility Guard):**
   - Pass `randomizeOnReload` & `profileDefaultMode` from `admin/src/App.tsx` into `LiveDataSection.tsx`.
   - When `randomizeOnReload && profileDefaultMode !== 'default'`, render a compact warning `<Card>` / `<Badge tone="warn">` at the top of the `Chats` tab explaining that client-side reload randomization is enabled and will override custom chat names/applied seeds on User Portal reload, with a compact button to jump straight to `Chat & Profile Defaults`.
2. **`SYNC-06` (Page-Aware `LivePreviewPane`):**
   - Pass `activeSection` & `schema` into `LivePreviewPane.tsx`.
   - Automatically derive the matching preview query path from `activeSection`:
     - `page:facebook-messenger` -> `/?entry=facebook-messenger`
     - `page:instagram-direct` -> `/?entry=instagram-direct`
     - `page:support-center` -> `/?view=support&trg=support-help`
     - `page:windows-light-page` -> `/?view=support&trg=windows-light`
     - Any dynamic manifest page -> `/?entry=<pageId>` (if entry) or `/?view=support&trg=<firstRouteId>` (if trg)
     - Non-page sections (`overview`, `global-config`, etc.) -> `/` (Active Global Route)
   - Add a compact `<Select compact autoWidth>` in `LivePreviewPane` header allowing the admin to toggle between `Auto (Follow Active Section)`, `Global Default (/)`, or any installed Entry/Target route without editing Global config.
3. **`SYNC-07` (`JsonInspectorSection` Legacy Key Hygiene):**
   - Strip deprecated dead keys (`popup.autoShowOnEntry`, `popup.autoShowDelayMs`) from the formatted JSON baseline in `JsonInspectorSection.tsx` (matching `Global App Config` form behavior) and surface a subtle non-blocking note if an admin pastes them, preventing confusing no-op edits while preserving backend backwards compatibility.
4. **`SYNC-09` (`site.defaultChatId` Live Chat Validation & Dropdown):**
   - Backend (`src/core/apiEngine.ts`): In `PATCH /api/admin/config`, after `validateAppConfigPatch` passes, if `validation.patch.site?.defaultChatId !== undefined`, verify `chats.some((c) => c.id === validation.patch.site!.defaultChatId)`; if missing, return `400 INVALID_APP_CONFIG` (`Referenced site.defaultChatId does not exist in chats`).
   - Admin UI (`admin/src/components/ConfigSection.tsx` + `admin/src/App.tsx`): Pass `chats` to `ConfigSection` and render `site.defaultChatId` as a compact `<Select>` listing all live chats (`#${c.id} — ${c.name}`), falling back safely to number input only if `chats` is empty.

### Phase 02 Verification Gate
- New unit tests in `tests/` verify `PATCH /api/admin/config { site: { defaultChatId: 999 } }` returns `400 INVALID_APP_CONFIG`, while valid chat ID (e.g. `1`) returns `200 OK`.
- `npm test`, `npm run lint`, `npm run build`, `npm run cf:build:all` all pass (`0` errors).
- Live Chromium Playwright verification on `/admin/` (`1440×900` & `390×844`, light + dark themes):
  - Opening `InstagramEntryPage`, `SupportPage`, or `windowsLight` with Live Preview open updates iframe route automatically.
  - `Chat & Profile Defaults` renders `Default Chat` as live `<Select>` dropdown.
  - Enabling `randomizeOnReload` shows the compact notice in `Live Data -> Chats`.
  - `JsonInspectorSection` omits dead legacy `popup.autoShowOnEntry` & `popup.autoShowDelayMs`.
  - `0` console errors, `0px` horizontal overflow, `--radius: 0rem` preserved.
- Update `003`, `004`, `005`, `project/changelog/phase-and-update-logs.md`, and `MEMORY.md`.
