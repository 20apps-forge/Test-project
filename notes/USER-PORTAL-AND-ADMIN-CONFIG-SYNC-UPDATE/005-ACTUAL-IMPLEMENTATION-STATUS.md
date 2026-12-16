# 005 — Actual Implementation Status (`USER-PORTAL-AND-ADMIN-CONFIG-SYNC-UPDATE`)

- **Ground Truth Snapshot:** `Baseline 63` + **Phases `01–02` Completed (`2026-12-16` — Track Complete)**
- **Verified Automated Suite:** `157 / 157` tests PASS across `16` suites (`0` failed)
- **Live Sync Audit Baseline:** `notes/036-USER-PORTAL-AND-ADMIN-CONFIG-SYNC-FINAL-FORENSIC-AUDIT-REPORT.md`

---

## 1. Currently Working & Live-Verified Features (Post-Phase 02 — Complete)

| Capability | Status | Live Proof |
| :--- | :---: | :--- |
| **Schema ↔ Admin API ↔ Public API Key Parity** | **WORKING (`106/106`)** | `GET /api/admin/schema`, `GET /api/admin/config`, and `GET /api/config` return identical 106 leaf keys (`0` drift; includes `windowsLight.bottomBarNotice.enabled`). |
| **`ChatsPage` (`facebook-messenger`) Config Sync** | **WORKING (`23/23` keys)** | All `entryPopup`, `sidebar`, `chatArea`, `infoPanel`, `topNav.searchPlaceholder`, and `topNav.notificationsLabel` (`"Alerts, 5 unread"`) edits sync live to `/`. |
| **`InstagramEntryPage` (`instagram-direct`) Config Sync** | **WORKING (`17/17` keys)** | All `entryPopup`, `inbox`, and `thread` edits sync live to `/?entry=instagram-direct`, gated cleanly by Global `popup.enabled`. |
| **`SupportPage` (`support-center`) Config Sync** | **WORKING (`2/2` keys)** | `header.sectionPrefix` and `overview.topicsHeading` sync live to `/?view=support&trg=support-help`. |
| **`windowsLight` (`windows-light-page`) Config Sync** | **WORKING (`30/30` keys)** | All `topBannerPopup`, `mainDialogPopup`, `floatingCardNotice`, `bottomBarNotice` (including `enabled`), and `emptyState` keys sync live to `/?view=support&trg=windows-light`, with sequential capture-phase `Escape` dismissal (`Main -> Banner -> Floating`). |
| **Global `popup.enabled`, `activeTrgPageId` Accept & Partial `randomizeOnReload: false`** | **WORKING** | Global `popup.enabled = false` master-hides Entry Popups, timed Entry Popup `Accept` routes directly to `routing.activeTrgPageId`, and partial `PATCH { profiles: { randomizeOnReload: false } }` syncs server profiles immediately. |
| **Admin V2 Page-Aware Preview, `defaultChatId` Guard, Legacy-Free JSON & Reload Notice** | **WORKING** | `LivePreviewPane` auto-tracks active page routes + manual route `<Select>`, `site.defaultChatId` rejects unknown IDs (`400`) & renders live chat `<Select>`, `JsonInspectorSection` hides dead legacy `popup.*` keys & warns if pasted, and `LiveDataSection` warns when `randomizeOnReload` is active with one-click jump to `Chat & Profile Defaults`. |
| **`LiveDataSection` Chat / Message / Profile / Task CRUD** | **WORKING** | Chat rename/unread/blueDot/mute, message send/delete, USA Girls profile apply, and Admin Tasks CRUD persist and sync to User Portal (when `randomizeOnReload = false`). |
| **Config History & Rollback / Reset Defaults** | **WORKING** | Up to 10 snapshots persisted, `If-Match` optimistic revision conflict checking (`409`), atomic rollback & reset restore both `config` and `profiles`. |
| **Compact Zero-Radius Responsive UI & Themes** | **WORKING** | Admin V2 enforces `--radius: 0rem`, `0` shadows, dark/light themes, Segoe UI stack, and `0px` horizontal overflow on desktop (`1440×900`) and mobile (`390×844`) across Admin + all 4 User Portal pages. |

---

## 2. Track Implementation Matrix (`9 / 9` Done — Track Complete)

| ID | Phase | Verified Working Behavior | Status |
| :--- | :---: | :--- | :---: |
| `SYNC-01` | Phase 01 | Global `popup.enabled = false` master-disables ALL Entry Page timed popups. | **COMPLETED / LIVE VERIFIED** |
| `SYNC-02` | Phase 01 | Unread ARIA label interpolates `${config.notificationsLabel}, ${notificationsCount} unread`. | **COMPLETED / LIVE VERIFIED** |
| `SYNC-03` | Phase 01 | Timed Entry Popup Accept routes directly to `routing.activeTrgPageId`. | **COMPLETED / LIVE VERIFIED** |
| `SYNC-05` | Phase 01 | Partial `PATCH { profiles: { randomizeOnReload: false } }` immediately applies configured `defaultMode`/`defaultScope` profiles on server. | **COMPLETED / LIVE VERIFIED** |
| `SYNC-08` | Phase 01 | `bottomBarNotice.enabled` toggle active (`106` keys) & capture-phase sequential `Escape` wired across `windowsLight` popups/notices. | **COMPLETED / LIVE VERIFIED** |
| `SYNC-04` | Phase 02 | Compact inline warning banner + `Open Profile Defaults` jump button shown in `LiveDataSection` whenever `randomizeOnReload` is active. | **COMPLETED / LIVE VERIFIED** |
| `SYNC-06` | Phase 02 | Page-aware auto-route preview + compact `Preview route` `<Select>` switcher in `LivePreviewPane` with safe `/` fallback. | **COMPLETED / LIVE VERIFIED** |
| `SYNC-07` | Phase 02 | Dead legacy `popup.autoShowOnEntry`/`autoShowDelayMs` omitted from `JsonInspectorSection` baseline view with warning if pasted. | **COMPLETED / LIVE VERIFIED** |
| `SYNC-09` | Phase 02 | Backend rejects non-existent `site.defaultChatId` (`400 INVALID_APP_CONFIG`) & Admin UI renders a live chat `<Select>`. | **COMPLETED / LIVE VERIFIED** |

---

## 3. Intentionally Static / Out-of-Scope Surfaces (`SYNC-10`)
- `SupportPage` route titles, descriptions, `responseEta`, and `topics[]` (`BUILTIN_TRG_ROUTE_METADATA` in `src/trgCore/trgRouting.ts:33-120`) remain static code constants.
- `LiveDataSection` Admin Tasks remain Admin-internal operational records (not displayed on the read-only User Portal).
- Public read-only decorative chrome (`ChatsPage` top-nav tabs, composer/call triggers, `windowsLight` DemoDesk mockup) remains read-only by architecture rule (`AGENTS.md` Rule 1).
