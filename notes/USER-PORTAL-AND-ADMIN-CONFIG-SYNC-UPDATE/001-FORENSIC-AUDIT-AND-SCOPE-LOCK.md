# 001 — Forensic Audit & Strict Scope Lock (`USER-PORTAL-AND-ADMIN-CONFIG-SYNC-UPDATE`)

- **Authoritative Baseline:** `Baseline 63` (`notes/BASELINE/63_USER_PORTAL_ADMIN_CONFIG_SYNC_BASELINE_FREEZE.md`)
- **Audit Source:** `notes/036-USER-PORTAL-AND-ADMIN-CONFIG-SYNC-FINAL-FORENSIC-AUDIT-REPORT.md`
- **Total Verified Real Defects to Fix:** **9** (`1 High`, `5 Medium`, `3 Low`) — `SYNC-01` through `SYNC-09`
- **Out-of-Scope Documented Static Boundary:** `SYNC-10` (static `SupportPage` `BUILTIN_TRG_ROUTE_METADATA`, Admin-only `tasks`, read-only public icons)

---

## 1. Verified Bug Catalog (100% Source + Live Verified)

| ID | Severity | File(s) & Exact Line(s) | Verified Defect Summary | Assigned Phase |
| :--- | :---: | :--- | :--- | :---: |
| **`SYNC-01`** | **High** | `src/pages/entry/ChatsPage/Page.tsx:71`<br>`src/pages/entry/InstagramEntryPage/Page.tsx:74` | `resolveTimedEntryPopupSettings()` uses `entryPopup?.enabled ?? popupConfig.enabled`. Because `entryPopup.enabled` defaults to boolean `true`, setting Global `popup.enabled = false` NEVER disables timed entry popups on `ChatsPage` or `InstagramEntryPage`. | **Phase 01** |
| **`SYNC-02`** | **Medium** | `src/components/entryPages/ChatsPage/layout/TopNav.tsx:114-118` | When `notificationsCount > 0`, `aria-label` hardcodes `` `Notifications, ${notificationsCount} unread` `` instead of interpolating `config.notificationsLabel`, silently ignoring Admin edits whenever unread chats exist. | **Phase 01** |
| **`SYNC-03`** | **Medium** | `src/App.tsx:676-683`<br>`src/pages/entry/InstagramEntryPage/Page.tsx:186` | Timed Entry Popup `Accept` routes via `resolveTargetByTrigger('manual', appConfig.routing)` (which defaults to `'windows-light'` in `triggerTargetMap.manual`), bypassing Admin updates to `routing.activeTrgPageId` (e.g. `'support-help'`). Standalone `InstagramEntryPage` also uses `'instagram-support'` instead of `activeTrgPageId`. | **Phase 01** |
| **`SYNC-04`** | **Medium** | `admin/src/components/LiveDataSection.tsx:335-402`<br>`admin/src/App.tsx:968-1005` | When `profiles.randomizeOnReload = true` and `defaultMode !== 'default'`, `src/App.tsx:283-336` overwrites Admin `LiveDataSection` chat renames and applied profiles client-side on every reload, while `LiveDataSection` shows zero warning/status indicator to the Admin. | **Phase 02** |
| **`SYNC-05`** | **Medium** | `src/core/apiEngine.ts:1046-1065, 2094-2108` | Partial `PATCH /api/admin/config { profiles: { randomizeOnReload: false } }` skips server `applyProfileTransform` because the guard only checks `patchedProfiles.defaultMode !== undefined || patchedProfiles.defaultScope !== undefined`, leaving server `chats` stuck in `'default'` baseline mode. | **Phase 01** |
| **`SYNC-06`** | **Medium** | `admin/src/components/LivePreviewPane.tsx:7-95`<br>`admin/src/App.tsx:1093-1101` | `LivePreviewPane` hardcodes `${base}/?_preview_ts=${previewNonce}` regardless of which Admin page section is open (`InstagramEntryPage`, `SupportPage`, `windowsLight`), preventing direct per-page previewing without editing Global routing first. | **Phase 02** |
| **`SYNC-07`** | **Low** | `admin/src/components/JsonInspectorSection.tsx:16-38, 134-187` | Legacy `popup.autoShowOnEntry` & `popup.autoShowDelayMs` remain exposed in `JsonInspectorSection` raw JSON (and accepted `200 OK` by API) despite being hidden from `Global App Config` and completely shadowed by per-page `entryPopup.*` at runtime. | **Phase 02** |
| **`SYNC-08`** | **Low** | `src/pages/trg/windowsLight/page.manifest.json:62-65`<br>`src/components/trgpages/windowsLight/page.config.tsx:42-45, 105-109, 202-205`<br>`src/pages/trg/windowsLight/Page.tsx:358-420`<br>`src/components/trgpages/windowsLight/trgPopup.tsx:40-101`<br>`src/components/trgpages/windowsLight/sections/NoticeModels.tsx:30-90` | `windowsLight` `bottomBarNotice` lacks an `enabled` toggle (`Page.tsx:418` hardcodes `isOpen={true}`), and `TopBannerTrgPopup` & `FloatingCardNoticeModel` do not honor `allowEscapeClose` (`Escape` key). Also `popup.cancelLabel` documentation clarity vs per-page `ignoreLabel`/`denyLabel`. | **Phase 01** |
| **`SYNC-09`** | **Low** | `src/core/apiEngine.ts:1011-1020`<br>`admin/src/components/ConfigSection.tsx:114-120, 148-255`<br>`admin/src/App.tsx:860-885` | `site.defaultChatId` accepts any positive integer (`>= 1`, e.g. `999` -> `200 OK`) even when no such chat ID exists in live `chats`, and Admin UI renders a free number input instead of a live chat `<Select>`. | **Phase 02** |

---

## 2. Exact Per-Phase Scope Locks

### Phase 01 Scope Lock — Core Config, Popup & Routing Sync (`SYNC-01`, `SYNC-02`, `SYNC-03`, `SYNC-05`, `SYNC-08`)
- **Allowed Files (Write List):**
  1. `src/pages/entry/ChatsPage/Page.tsx` (`SYNC-01`)
  2. `src/pages/entry/InstagramEntryPage/Page.tsx` (`SYNC-01`, `SYNC-03`)
  3. `src/components/entryPages/ChatsPage/layout/TopNav.tsx` (`SYNC-02`)
  4. `src/App.tsx` (`SYNC-03`)
  5. `src/core/apiEngine.ts` (`SYNC-05`)
  6. `src/pages/trg/windowsLight/page.manifest.json` (`SYNC-08`)
  7. `src/components/trgpages/windowsLight/page.config.tsx` (`SYNC-08`)
  8. `src/pages/trg/windowsLight/Page.tsx` (`SYNC-08`)
  9. `src/components/trgpages/windowsLight/trgPopup.tsx` (`SYNC-08`)
  10. `src/components/trgpages/windowsLight/sections/NoticeModels.tsx` (`SYNC-08`)
  11. `src/generated/pages.manifest.gen.ts` & `src/generated/pages.ui.gen.ts` (auto-regenerated strictly via `npm run pages:sync` — NEVER hand-edited!)
  12. Targeted unit test files under `tests/` (only adding/updating tests for `SYNC-01`, `SYNC-02`, `SYNC-03`, `SYNC-05`, `SYNC-08`)
  13. Governance logs: `notes/USER-PORTAL-AND-ADMIN-CONFIG-SYNC-UPDATE/{003,004,005}*.md`, `MEMORY.md`
- **Strictly Forbidden in Phase 01:**
  - Zero edits inside `admin/**`, `manage/**`, `server.ts`, `functions/**`, `scripts/**`, `migrations/**`, `src/pages/trg/SupportPage/**`, or `src/components/ui/**`.
  - Zero redesign of User Portal layout, visual styles, colors, or fonts.

### Phase 02 Scope Lock — Admin UX, Page-Aware Preview & Validation Sync (`SYNC-04`, `SYNC-06`, `SYNC-07`, `SYNC-09`)
- **Allowed Files (Write List):**
  1. `src/core/apiEngine.ts` (`SYNC-09`: validate `site.defaultChatId` against live `chats` IDs)
  2. `admin/src/App.tsx` (`SYNC-04`, `SYNC-06`, `SYNC-09`: pass `randomizeOnReload` / `profileDefaultMode` to `LiveDataSection`, pass `activeSection` & `schema` to `LivePreviewPane`, pass `chats` to `ConfigSection` for `site.defaultChatId`)
  3. `admin/src/components/LiveDataSection.tsx` (`SYNC-04`: compact inline notice when `profiles.randomizeOnReload` is active)
  4. `admin/src/components/LivePreviewPane.tsx` (`SYNC-06`: page-aware default route + compact route switcher dropdown)
  5. `admin/src/components/JsonInspectorSection.tsx` (`SYNC-07`: strip deprecated legacy `popup.autoShowOnEntry` & `popup.autoShowDelayMs` from editor display/default baseline + show compact info notice if pasted)
  6. `admin/src/components/ConfigSection.tsx` (`SYNC-09`: render `site.defaultChatId` as compact live `<Select>` of existing chats)
  7. Targeted unit test files under `tests/` (only adding tests for `SYNC-04`, `SYNC-06`, `SYNC-07`, `SYNC-09`)
  8. Governance logs & docs sync: `notes/USER-PORTAL-AND-ADMIN-CONFIG-SYNC-UPDATE/{003,004,005}*.md`, `project/changelog/phase-and-update-logs.md`, `MEMORY.md`
- **Strictly Forbidden in Phase 02:**
  - Zero edits to `src/pages/**`, `src/components/**`, `manage/**`, `server.ts`, `functions/**`, `migrations/**`.
  - Zero violation of Admin V2 UI rules (`--radius: 0rem`, zero shadows, zero imports from root `src/`, compact single-component `ui/` primitives only).
