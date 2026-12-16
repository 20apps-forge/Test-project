# 003 — Phase Completion Log (`USER-PORTAL-AND-ADMIN-CONFIG-SYNC-UPDATE`)

- **Baseline Freeze:** `Baseline 63` (`notes/BASELINE/63_USER_PORTAL_ADMIN_CONFIG_SYNC_BASELINE_FREEZE.md`)
- **Audit Reference:** `notes/036-USER-PORTAL-AND-ADMIN-CONFIG-SYNC-FINAL-FORENSIC-AUDIT-REPORT.md`
- **Track Status:** **Completed (`2 / 2` Phases Completed — All `9 / 9` Sync Findings Resolved & Live Verified)**

---

## Live Progress Summary

| Metric | Value |
| :--- | :--- |
| **Total Phases Planned** | `2` |
| **Phases Completed** | `2` (`Phase 01`, `Phase 02`) |
| **Phases Remaining** | `0` |
| **Bugs Resolved / Total** | **`9 / 9`** (`SYNC-01` – `SYNC-09` all resolved & live-verified) |
| **Current Verified Suite** | **`157 / 157` tests PASS** across `16` suites, `0` TS lint errors (`app`/`functions`/`admin`), `106 / 106` leaf key parity |

---

## Phase Ledger

### Phase 01 — Core Config, Popup & Routing Sync Hardening
- **Status:** `COMPLETED` (`2026-12-16`)
- **Target Scope IDs:** `SYNC-01`, `SYNC-02`, `SYNC-03`, `SYNC-05`, `SYNC-08`
- **Implemented Features / Fixes:**
  1. **`SYNC-01` (Global `popup.enabled` master gate):** Updated `resolveTimedEntryPopupSettings()` in `src/pages/entry/ChatsPage/Page.tsx` and `src/pages/entry/InstagramEntryPage/Page.tsx` to `const enabled = popupConfig.enabled && (entryPopup?.enabled ?? true);` so disabling Global `popup.enabled` master-hides all Entry Page timed popups.
  2. **`SYNC-02` (`ChatsPage` `topNav.notificationsLabel`):** Updated `src/components/entryPages/ChatsPage/layout/TopNav.tsx` to interpolate `` `${config.notificationsLabel}, ${notificationsCount} unread` `` instead of hardcoded `"Notifications"`.
  3. **`SYNC-03` (Timed Entry Popup `Accept` routing):** Updated `src/App.tsx` (`onAcceptEntryPopup`) to route directly to `appConfig.routing.activeTrgPageId` instead of `resolveTargetByTrigger('manual', appConfig.routing)`, and aligned standalone fallback in `src/pages/entry/InstagramEntryPage/Page.tsx` to `'manual'`.
  4. **`SYNC-05` (Partial `randomizeOnReload: false` server profile transform):** Updated `src/core/apiEngine.ts` so partial `PATCH /api/admin/config { profiles: { randomizeOnReload: false } }` runs pre-lock `prefetchAutoProfilesOutsideLock` and triggers `applyProfileTransform` when effective `defaultMode !== 'default'`.
  5. **`SYNC-08` (`windowsLight` `bottomBarNotice.enabled` + sequential capture-phase `Escape`):** Added `enabled: true` to `windowsLight` `bottomBarNotice` (`page.manifest.json`, `page.config.tsx` via `mergeMixedSection`), wired `bottomBarEnabled` & sequential `allowEscapeClose` gating in `src/pages/trg/windowsLight/Page.tsx`, added capture-phase (`capture: true` + `stopImmediatePropagation()`) `Escape` listeners to `TopBannerTrgPopup` (`trgPopup.tsx`) and `FloatingCardNoticeModel` (`NoticeModels.tsx`) so pressing `Escape` dismisses layers strictly one-by-one without leaking to `App.tsx`, and ran `npm run pages:sync` (`106 / 106` leaf parity).
- **Scope Isolation Verified:** Zero edits in `admin/**`, `manage/**`, `server.ts`, `functions/**`, `migrations/**`, `SupportPage/**`, or unrelated User Portal layouts.
- **Files Touched:**
  - `src/pages/entry/ChatsPage/Page.tsx`
  - `src/pages/entry/InstagramEntryPage/Page.tsx`
  - `src/components/entryPages/ChatsPage/layout/TopNav.tsx`
  - `src/App.tsx`
  - `src/core/apiEngine.ts`
  - `src/pages/trg/windowsLight/page.manifest.json`
  - `src/components/trgpages/windowsLight/page.config.tsx`
  - `src/pages/trg/windowsLight/Page.tsx`
  - `src/components/trgpages/windowsLight/trgPopup.tsx`
  - `src/components/trgpages/windowsLight/sections/NoticeModels.tsx`
  - `src/generated/pages.manifest.gen.ts` *(via `npm run pages:sync`)*
  - `src/runner/entryRouting.test.ts`, `src/components/trgpages/windowsLight/windowsLight.test.ts`, `server.test.ts`
  - Governance docs (`notes/USER-PORTAL-AND-ADMIN-CONFIG-SYNC-UPDATE/{003,004,005}*.md`, `notes/MANIFEST.md`, `project/changelog/phase-and-update-logs.md`, `MEMORY.md`)
- **Verification Output:**
  - `npm run pages:sync` -> `2 entry + 2 trg` (`106 / 106` leaf parity across `/api/admin/schema`, `/api/admin/config`, `/api/config`).
  - `npm test` -> **`155 / 155` PASS** across `16` suites (`0` fail).
  - `npm run lint` -> **`0` errors** (`lint:app`, `lint:functions`, `lint:admin`).
  - `npm run cf:build:all` -> clean `dist/`, `.wrangler/functions-dist/`, `admin/dist/`, `manage/`.
  - Live headless Chromium Playwright audit (`http://localhost:3000`): verified `SYNC-01`, `SYNC-02`, `SYNC-03`, `SYNC-05`, `SYNC-08`, **`0` console errors / `0` warnings**.

---

### Phase 02 — Admin UX, Page-Aware Preview & Validation Sync
- **Status:** `COMPLETED` (`2026-12-16`)
- **Target Scope IDs:** `SYNC-04`, `SYNC-06`, `SYNC-07`, `SYNC-09`
- **Implemented Features / Fixes:**
  1. **`SYNC-04` (`LiveDataSection` `randomizeOnReload` warning):** Added compact inline warning notice (`data-randomize-warning="true"`) inside `admin/src/components/LiveDataSection.tsx` whenever `randomizeOnReload && profileDefaultMode !== 'default'` with one-click `Open Profile Defaults` button wired in `admin/src/App.tsx` to navigate to `'messaging'` (`Chat & Profile Defaults`).
  2. **`SYNC-06` (Page-aware `LivePreviewPane`):** Added `routeIds?: string[]` to `PageManifestSummary` (`admin/src/types.ts`), exported `resolveSectionPreviewQuery()` & `buildPreviewRouteOptions()` in `admin/src/components/LivePreviewPane.tsx`, wired `activeSection` & `schema` from `admin/src/App.tsx`, and added a compact `Preview route` `<Select>` (`auto`, `root`, plus all installed Entry & Target routes) with dynamic `externalUrl` sync and safe fallback to `/` (`ERR-SYNC-08`).
  3. **`SYNC-07` (`JsonInspectorSection` legacy cleanup):** Exported `stripDisplayOnlyKeys()` & `findDeprecatedLegacyPopupKeys()` in `admin/src/components/JsonInspectorSection.tsx` to omit deprecated dead legacy keys (`popup.autoShowOnEntry`, `popup.autoShowDelayMs`) from the formatted baseline JSON while preserving per-page `pages.*.entryPopup.*` keys and showing a compact inline warning (`data-deprecated-keys-warning="true"`) if pasted.
  4. **`SYNC-09` (`site.defaultChatId` backend guard + live chat `<Select>`):** Added live `chats.some((c) => c.id === validation.patch.site!.defaultChatId)` validation in `src/core/apiEngine.ts` returning `400 INVALID_APP_CONFIG` on unknown IDs (`ERR-SYNC-04`), and passed `chats` into `ConfigSection` (`admin/src/App.tsx` -> `admin/src/components/ConfigSection.tsx`) to render `site.defaultChatId` as a constrained live chat `<Select>` with safe `#id (Not in live chats)` fallback (`ERR-SYNC-05`).
- **Scope Isolation Verified:** Zero edits in `src/pages/**`, `src/components/**`, `manage/**`, `server.ts`, `functions/**`, or `migrations/**`. Admin V2 maintains `--radius: 0rem`, zero shadows, and zero imports from root `src/`.
- **Files Touched:**
  - `src/core/apiEngine.ts`
  - `admin/src/types.ts`
  - `admin/src/App.tsx`
  - `admin/src/components/LiveDataSection.tsx`
  - `admin/src/components/LivePreviewPane.tsx`
  - `admin/src/components/JsonInspectorSection.tsx`
  - `admin/src/components/ConfigSection.tsx`
  - `admin/dist/*` *(rebuilt via `npm run build:admin`)*
  - `server.test.ts`, `scripts/adminApp.test.ts`
  - Governance docs (`notes/USER-PORTAL-AND-ADMIN-CONFIG-SYNC-UPDATE/{003,004,005}*.md`, `notes/MANIFEST.md`, `project/changelog/phase-and-update-logs.md`, `MEMORY.md`)
- **Verification Output:**
  - `npm run build:admin && npm run pages:sync` -> clean `admin/dist/` + `2 entry + 2 trg`.
  - `npm test` -> **`157 / 157` PASS** across `16` suites (`0` fail).
  - `npm run lint` -> **`0` errors** (`lint:app`, `lint:functions`, `lint:admin`).
  - `npm run cf:build:all` -> clean `dist/`, `.wrangler/functions-dist/`, `admin/dist/`, `manage/`.
  - Live headless Chromium Playwright audit (`http://localhost:3000/admin/`): verified `SYNC-04` warning + jump to `?section=messaging`, `SYNC-06` auto-route (`windowsLight` -> `?view=support&trg=windows-light`, `InstagramEntryPage` -> `?entry=instagram-direct`, manual override -> `?view=support&trg=support-help`), `SYNC-07` clean `popup` JSON baseline + pasted legacy key warning, `SYNC-09` backend `400` on `999` / `200` on `2` + live 9-chat `<select aria-label="Default Chat ID">`, `0px` horizontal overflow on desktop (`1440×900`) & mobile (`390×844`), and **`0` console errors / `0` warnings**.
