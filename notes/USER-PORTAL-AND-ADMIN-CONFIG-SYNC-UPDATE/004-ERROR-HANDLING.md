# 004 — Error Handling & Validation Guard Registry (`USER-PORTAL-AND-ADMIN-CONFIG-SYNC-UPDATE`)

- **Authoritative Baseline:** `Baseline 63` (`notes/BASELINE/63_USER_PORTAL_ADMIN_CONFIG_SYNC_BASELINE_FREEZE.md`)
- **Purpose:** Tracks all currently active error/validation guards across User Portal, Admin V2, and Backend API, plus every new error/validation guard planned in `Phase 01` & `Phase 02`.

---

## 1. Existing Verified Error & Validation Guards (Active at `Baseline 63`)

| Layer | File(s) | Active Guard / Behavior |
| :--- | :--- | :--- |
| **Backend Schema & Patch Validation** | `src/App.Config.ts`, `src/core/pageManifest.ts` | Strict `additionalProperties: false`, prototype-pollution key blocks (`__proto__`, `constructor`, `prototype`), numeric bounds (`apiTimeoutMs`: `500–60000`, `*DelayMs`: `0–120000`), non-empty string trimming (`<= 2000` chars), valid enum/pageId/routeId checks (`400 INVALID_APP_CONFIG`). |
| **Backend Concurrency & Conflict Protection** | `src/core/apiEngine.ts` | Serialized `withMutationLock`, optional optimistic concurrency via `If-Match` -> `409 CONFIG_REVISION_CONFLICT`, atomic rollback of in-memory state if `persistState()` fails (`503 STORAGE_WRITE_FAILED` or `409 KV_REVISION_CONFLICT`). |
| **Backend Security & Auth Guards** | `src/core/apiEngine.ts` | Fail-closed `/api/admin/*` unless `ALLOW_UNAUTHENTICATED_ADMIN="true"` (`503 ADMIN_AUTH_NOT_CONFIGURED`), timing-safe token comparison (`401 UNAUTHORIZED`), per-IP mutation & auth-failure rate limiting (`429 RATE_LIMITED`), `100KB` JSON payload limit (`413 PAYLOAD_TOO_LARGE`), `application/json` check (`415 UNSUPPORTED_MEDIA_TYPE`), public write block (`403 ADMIN_ONLY`). |
| **User Portal Resilience** | `src/App.tsx`, `src/components/shared/ErrorBoundary.tsx`, `src/core/apiClient.ts` | `8000ms` fetch timeout, graceful fallback to built-in `GLOBAL_APP_CONFIG` & `CHAT_LIST` if API unreachable, `randomuser.me` `3000ms` timeout fallback to deterministic local USA Girls profiles, `ErrorBoundary` catch for runtime render faults, safe URL override validation against installed page/route IDs. |
| **Admin V2 UI Guards** | `admin/src/App.tsx`, `admin/src/components/{ConfigSection,LiveDataSection,JsonInspectorSection,ConfirmBar}.tsx` | Session restore cancellation & `401`/`403` auto-logout, unsaved-change indicators & refresh confirmation bar, invalid JSON syntax blocking (`JsonInspectorSection`), inline numeric range validation (`ConfigSection`), row-level busy locks & delete confirmation bars (`LiveDataSection`), inline rollback confirmation (`HistorySection`). |

---

## 2. New Error, Validation & Sync Guards Planned in This Track

| Guard ID | Target Phase | Status | Exact File(s) | Problem Prevented | Exact Guard Implementation |
| :--- | :---: | :---: | :--- | :--- | :--- |
| **`ERR-SYNC-01`** | **Phase 01** | **ACTIVE / VERIFIED** | `src/pages/entry/ChatsPage/Page.tsx`<br>`src/pages/entry/InstagramEntryPage/Page.tsx` | Silent bypass of Global `popup.enabled = false` by per-page timed popups (`SYNC-01`). | Enforces `enabled = popupConfig.enabled && (entryPopup?.enabled ?? true)` in `resolveTimedEntryPopupSettings()`. |
| **`ERR-SYNC-02`** | **Phase 01** | **ACTIVE / VERIFIED** | `src/core/apiEngine.ts` | Server profile state stuck in `'default'` after partial `{ profiles: { randomizeOnReload: false } }` PATCH (`SYNC-05`). | Triggers `applyProfileTransform` and pre-lock randomuser prefetch whenever `patchedProfiles.randomizeOnReload === false` while `defaultMode !== 'default'`. |
| **`ERR-SYNC-03`** | **Phase 01** | **ACTIVE / VERIFIED** | `src/components/trgpages/windowsLight/{trgPopup.tsx,sections/NoticeModels.tsx}`<br>`src/pages/trg/windowsLight/Page.tsx` | `windowsLight` `Escape` handler firing inconsistently, closing multiple layers simultaneously, or leaking to `App.tsx` (`SYNC-08`). | Capture-phase (`capture: true` + `stopImmediatePropagation()`) `Escape` handlers gated sequentially: `MainDialogTrgPopup` closes first -> `TopBannerTrgPopup` (`!isMainDialogOpen`) -> `FloatingCardNoticeModel` (`!isMainDialogOpen && !isTopBannerOpen`), all honoring `dismissPolicy.allowEscapeClose`. |
| **`ERR-SYNC-04`** | **Phase 02** | **ACTIVE / VERIFIED** | `src/core/apiEngine.ts` | Accepting non-existent `site.defaultChatId` (e.g. `999`) with `200 OK`, causing silent fallback on User Portal (`SYNC-09`). | Validates `chats.some((c) => c.id === validation.patch.site!.defaultChatId)` inside `PATCH /api/admin/config`; rejects unknown IDs with HTTP `400` (`code: 'INVALID_APP_CONFIG'`). |
| **`ERR-SYNC-05`** | **Phase 02** | **ACTIVE / VERIFIED** | `admin/src/components/ConfigSection.tsx` | Admin entering out-of-range chat ID in free numeric input (`SYNC-09`). | Renders `site.defaultChatId` as a constrained live `<Select>` bound to `chats`, with safe `#id (Not in live chats)` fallback option if saved ID is temporarily absent. |
| **`ERR-SYNC-06`** | **Phase 02** | **ACTIVE / VERIFIED** | `admin/src/components/LiveDataSection.tsx` | Admin renaming chats or applying seeded profiles while `profiles.randomizeOnReload = true`, unaware that User Portal will overwrite names on reload (`SYNC-04`). | Renders compact inline warning notice (`data-randomize-warning="true"`) whenever `randomizeOnReload && profileDefaultMode !== 'default'` with one-click `Open Profile Defaults` jump to `'messaging'`. |
| **`ERR-SYNC-07`** | **Phase 02** | **ACTIVE / VERIFIED** | `admin/src/components/JsonInspectorSection.tsx` | Admin editing dead legacy keys (`popup.autoShowOnEntry`, `popup.autoShowDelayMs`) expecting runtime changes (`SYNC-07`). | Omits deprecated legacy keys from formatted baseline view (`stripDisplayOnlyKeys`) and shows compact `data-deprecated-keys-warning="true"` warning note if manually pasted. |
| **`ERR-SYNC-08`** | **Phase 02** | **ACTIVE / VERIFIED** | `admin/src/components/LivePreviewPane.tsx` | Invalid/stale preview route when switching sections or deleting dynamic page (`SYNC-06`). | Validates preview route override against live `schema` installed entry/trg routes (`resolveSectionPreviewQuery` / `buildPreviewRouteOptions`) and falls back safely to `/` when unavailable. |
