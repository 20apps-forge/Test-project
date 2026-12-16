# `001` — Forensic Audit Lock & Per-Phase Scope Lock (`Baseline 62`)

> **Authoritative Anchor:** [`../BASELINE/62_CURRENT_FORENSIC_CONTINUATION_BASELINE_FREEZE.md`](../BASELINE/62_CURRENT_FORENSIC_CONTINUATION_BASELINE_FREEZE.md)
> **Matched Forensic Audit:** [`../035-ADMIN-PANEL-AND-BACKEND-FORENSIC-AUDIT-REPORT.md`](../035-ADMIN-PANEL-AND-BACKEND-FORENSIC-AUDIT-REPORT.md)

---

## 1. Audited Bug Matrix Matched to `Baseline 62` (`19` Verified Findings)

| Bug ID | Severity | Source Location (Verified) | Root Problem Summary | Assigned Phase |
| :--- | :---: | :--- | :--- | :---: |
| `ADMIN-BE-01` | Medium | `src/core/apiEngine.ts:875-888`, `admin/src/api.ts:213-229` | `GET /api/admin/config` is missing (`HTTP 404 NOT_FOUND`), forcing Admin V2 reads onto public `/api/config` & `/api/chats` (`public, max-age=0`). | **Phase 01** |
| `ADMIN-BE-02` | Medium | `src/core/apiEngine.ts:906-935, 941-1000`, `admin/src/App.tsx:368-374, 400-434` | `POST /api/admin/config/rollback` and `/reset` never sync `chats`/`profileConfig` when `appConfig.profiles` reverts (plus `App.tsx` ignores `res.chats`/`res.profileConfig` on `PATCH`/`Reset`/`Rollback`). | **Phase 01** (+ UI sync **Phase 03**) |
| `ADMIN-BE-03` | Medium | `src/core/apiEngine.ts:888-935` | No-op `PATCH /api/admin/config` (`{}` or identical config) pushes duplicate snapshots into 10-slot `configHistory` and rewrites all 7 tables unnecessarily. | **Phase 01** |
| `ADMIN-BE-04` | Low | `src/core/apiEngine.ts:1085-1089, 1135, 1220-1221` | `POST /api/admin/chats/profiles` silently ignores non-integer/non-number `seed` instead of returning `400 INVALID_SEED`; renaming a missed-call chat leaves stale old name in `chat.lastMsg`. | **Phase 01** |
| `ADMIN-BE-05` | Low | `src/core/apiEngine.ts:627, 914, 1226, 1855-1865` | `withMutationLock` holds the global write queue across external `fetchRandomUsers` HTTP I/O (`<= 60000ms`), blocking unrelated Admin writes. | **Phase 01** |
| `ADMIN-BE-06` | Low | `src/App.Config.ts:690-695, 778-791, 832-849, 988-995` | `validateAppConfigPatch` lacks explicit max string length caps on short labels/keys (`<= 200`) and copy/notices (`<= 2000`). | **Phase 01** |
| `ADMIN-BE-07` | Medium | `src/core/apiEngine.ts:810, 888-1000`, `admin/src/api.ts:209-301`, `server.ts:253, 297-300` | Multi-tab Admin saves silently overwrite each other (`expectedRev` resets on pre-write `syncFromPersistence`); production Express without `ENABLE_ADMIN_STATIC=true` serves Public `dist/index.html` at `/admin/`. | **Phase 02** |
| `ADMIN-UI-06` | Low | `admin/src/api.ts:209-257`, `admin/src/App.tsx:269, 300-443, 753-880` | `connectAndSync` depends on public routes; `fetchConfigHistory` swallows errors silently (`null`); `401`/`403` after connect leaves stale `sessionStorage` active instead of clearing & returning to `AuthGate`. | **Phase 02** |
| `ADMIN-UI-07` | Low | `vite.config.ts:180-188` vs `server.ts:271-273` | Dev Vite middleware serves `200 OK` HTML (`admin/dist/index.html`) for missing `/admin/assets/*.js` instead of `404 Asset not found`. | **Phase 02** |
| `ADMIN-UI-01` | **High** | `admin/src/App.tsx:366-378, 554, 581-586, 621-655` | Editing one config section, switching sections, and clicking `Save Changes` saves only the active section and overwrites `draftConfig`, wiping edits from prior sections; also lacks unified dirty state & `beforeunload` warning. | **Phase 03** |
| `ADMIN-UI-02` | Medium | `admin/src/components/JsonInspectorSection.tsx:18-78` | Raw JSON editor lacks live inline syntax error/ARIA invalid feedback, clears/ignores unsaved edits cleanly, and submits unchanged config payloads cleanly without no-op guard. | **Phase 03** |
| `ADMIN-UI-03` | Medium | `admin/src/components/ConfigSection.tsx:188-192, 221-236, 258-269, 407-413` | Numeric inputs allow out-of-range values (`apiTimeoutMs: 10`, `-5ms` delay) with `aria-invalid="false"`; blank draft mapping rows silently drop on Save; `enumOpts` `<Select>` lacks unknown-value fallback `<option>`. | **Phase 03** |
| `ADMIN-UI-04` | Medium | `admin/src/components/LivePreviewPane.tsx:36, 86-96` | `Desktop 1440px` mode actually renders an unscaled `~635px` narrow iframe (`max-w-[680px]` aside), forcing the Public Messenger into mobile layout. | **Phase 03** |
| `ADMIN-UI-05` | Medium | `admin/src/components/LiveDataSection.tsx:220-230, 381-474, 486-515, 682-796` | Non-integer seed silently coerces to `undefined`; `Messages` tab has no empty-`chats` placeholder/disabled send guard; modified chat name / task rows lack dirty indicator cues. | **Phase 03** |
| `ADOC-01` | Medium | `MEMORY.md:63, 84-90` | Lists `5` tables instead of `7`, claims `POST /api/chats/*` & `/api/workspace/tasks` are public (`403 ADMIN_ONLY`), claims `configSource` on `/api/admin/health`. | **Phase 04** |
| `ADOC-02` | Low | `project/architecture/server-and-api.md:36-37` | Claims nonexistent `runtimeLabel` & `configHistoryCount` on `/api/admin/health`; needs accurate `GET|PATCH /api/admin/config` shape after Phase 01. | **Phase 04** |
| `ADOC-03` | Low | `docs/api/http-and-edge-api.md:42` | Claims `PATCH /api/admin/config` returns only `{ config }` instead of `{ config, chats, profileConfig, ... }` (plus revision conflict docs). | **Phase 04** |
| `ADOC-04` | Medium | `docs/reference/configuration.md:26-39, 57` | Says `8` shared popup controls and omits `lockPopup`, `showIgnoreButton`, `allowEscapeClose` (`11` controls live in `App.tsx:488-533`). | **Phase 04** |
| `ADOC-05` | Low | `docs/guides/cloudflare-deployment.md:94-95` | Claims Admin V2 token is `"held in memory only"` instead of `window.sessionStorage` (`admin-v2-session`). | **Phase 04** |

---

## 2. Exact Per-Phase Scope Locks (Allowed vs. Strictly Forbidden)

- **Phase 01 Scope Lock (`ADMIN-BE-01`–`ADMIN-BE-06`):**
  - **Allowed:** `src/core/apiEngine.ts`, `src/App.Config.ts`, `src/App.Config.test.ts`, `server.test.ts`, `functions/api/cloudflareApi.test.ts`, plus `notes/` / `project/` / `MEMORY.md` phase sync.
  - **Forbidden:** Any edits to `admin/`, `manage/`, `src/pages/`, `src/components/`, `src/App.tsx`, `server.ts`, `vite.config.ts`, `migrations/`.
- **Phase 02 Scope Lock (`ADMIN-BE-07`, `ADMIN-UI-06`, `ADMIN-UI-07`):**
  - **Allowed:** `admin/src/api.ts`, `admin/src/types.ts`, `admin/src/App.tsx` (auth/session-expiry, `Refresh`/`ConfigHistory`/conflict handling ONLY), `admin/dist/` (rebuild), `src/core/apiEngine.ts` (optimistic revision hash header / `configRevision` + `threadsByChatId` on `/api/admin/config`), `server.ts`, `vite.config.ts`, `server.test.ts`, `scripts/adminApp.test.ts`, plus `notes/` / `project/` / `MEMORY.md` phase sync.
  - **Forbidden:** `manage/`, `src/pages/`, `src/components/`, `src/App.Config.ts`, `admin/src/components/{ConfigSection,JsonInspectorSection,LiveDataSection,LivePreviewPane}.tsx`.
- **Phase 03 Scope Lock (`ADMIN-UI-01`–`ADMIN-UI-05` + UI sync part of `ADMIN-BE-02`):**
  - **Allowed:** `admin/src/App.tsx`, `admin/src/components/{ConfigSection,JsonInspectorSection,LiveDataSection,LivePreviewPane}.tsx`, `admin/dist/` (rebuild via `npm run build:admin`), `scripts/adminApp.test.ts`, plus `notes/` / `project/` / `MEMORY.md` phase sync.
  - **Forbidden:** Any edits to `src/`, `server.ts`, `functions/`, `manage/`, `vite.config.ts`.
- **Phase 04 Scope Lock (`ADOC-01`–`ADOC-05` + Final Verification):**
  - **Allowed:** `MEMORY.md`, `project/architecture/server-and-api.md`, `project/changelog/phase-and-update-logs.md`, `project/MANIFEST.md`, `docs/api/http-and-edge-api.md`, `docs/reference/configuration.md`, `docs/guides/cloudflare-deployment.md`, `docs/development/testing.md`, `notes/**`.
  - **Forbidden:** Any runtime code changes in `src/`, `admin/src/`, `server.ts`, `functions/`, `manage/`, `vite.config.ts`.
