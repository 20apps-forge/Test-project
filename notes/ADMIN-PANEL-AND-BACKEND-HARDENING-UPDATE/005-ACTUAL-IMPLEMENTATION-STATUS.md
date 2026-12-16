# `005` — Actual Implementation Status Tracker (`Baseline 62`)

> **Rule:** Records strictly what is live-verified working right now vs. what remains pending across Phases `01`–`04` vs. intentional static/read-only behavior.

---

## 1. Currently Working Features (Live Verified at `Baseline 62`)

- **Public Multi-Page App (`src/`):** `2` Entry pages (`ChatsPage`, `InstagramEntryPage`), `2` Target pages (`SupportPage`, `windowsLight`), query-string routing, timed EntryPopups (`showCloseIcon` parity active) + `autoTrgRouting`, global `lockPopup` controls, USA Girls Profile Generator (`randomuser.me` + deterministic fallback), `win.mp3` audio unlock.
- **Full-Stack Web API & Storage (`src/core/apiEngine.ts`, `server.ts`, `functions/api/*`):** All persistence drivers (`node:sqlite`, `pg`, `neon`, `cloudflare-d1+r2`, `cloudflare-d1`, `cloudflare-r2`, `cloudflare-kv`, memory), timing-safe Bearer/`X-Api-Key` auth, fail-closed `503 ADMIN_AUTH_NOT_CONFIGURED`, rate limits, `100KB` streaming cap, `GET /api/admin/config` (`private, no-store`, `ETag`/`304`, `configRevision`), `If-Match` `409 CONFIG_REVISION_CONFLICT`, rollback/reset profile sync, no-op PATCH history dedupe, lock-free external `randomuser.me` prefetch, `400 INVALID_SEED`, missed-call rename sync, `200`/`2000` config length caps, `/admin` `404` when `ENABLE_ADMIN_STATIC=false`, `153/153` automated tests & `0` TS errors.
- **Admin Control Center V2 (`admin/src/*`):** AuthGate + `sessionStorage` session restore (`admin-v2-session`), `/api/admin/config` direct sync, optimistic `If-Match` forwarding, centralized `401`/`403` session cleanup, error-surfacing `fetchConfigHistory`, cross-section dirty diff save + `beforeunload` warning + live `chats`/`profileConfig` sync on `PATCH`/`Reset`/`Rollback`, live JSON syntax validation + `Discard Edits` + no-op guard, numeric range & draft-mapping validation + `enumOpts` fallback, `LiveDataSection` seed validation + empty-`chats` guard + modified-row cues, scaled `1440px` 3-column / `390px` `LivePreviewPane`, light/dark theme toggle, collapsible groupwise sidebar, `OverviewSection`, and `HistorySection` rollback (`0` console errors, `0px` mobile overflow).
- **Dev Page Manager (`/manage/`):** Verified clean post-`MANAGE-AND-PLATFORM-HARDENING-UPDATE/` (`5/5` phases complete).

---

## 2. Completed Bugfixes (`19 / 19` Resolved — `0` Pending)

- **Phase 01 (`ADMIN-BE-01`–`ADMIN-BE-06`) — `[COMPLETED]`:**
  - `GET /api/admin/config` active (`private, no-store`, `ETag`/`304`), `POST /api/admin/config/reset` & `/rollback` sync `chats`/`profileConfig` atomically, no-op `PATCH` returns `unchanged: true` without history/DB churn, `POST /api/admin/chats/profiles` enforces safe-integer `seed`, `PATCH /api/admin/chats/:id` syncs missed-call `lastMsg`, `fetchRandomUsers` prefetches outside `withMutationLock`, and `validateAppConfigPatch` enforces `200`/`2000` string caps.
- **Phase 02 (`ADMIN-BE-07`, `ADMIN-UI-06`, `ADMIN-UI-07`) — `[COMPLETED]`:**
  - `admin/src/api.ts` syncs via `/api/admin/config` with `configRevision` & `If-Match` (`409 CONFIG_REVISION_CONFLICT`); `fetchConfigHistory` propagates errors; post-connect `401`/`403` clears `admin-v2-session` across all actions; Vite dev `/admin/assets/*` returns `404 Asset not found`; Express prod returns `404 Admin UI is disabled` when `ENABLE_ADMIN_STATIC=false`.
- **Phase 03 (`ADMIN-UI-01`–`ADMIN-UI-05` + `ADMIN-BE-02` client sync) — `[COMPLETED]`:**
  - Cross-section edits merge cleanly via `computeConfigDiffPatch` + `mergeConfigPatches` on `Save Changes`, `hasUnsavedChanges` + `beforeunload` protect form/JSON/LiveData drafts, `PATCH`/`Reset`/`Rollback` sync `chats` & `profileConfig`, `JsonInspectorSection` adds live syntax validation + `Discard Edits` + no-op Save guard, `ConfigSection` adds field-aware range validation (`500..60000`, `0..120000`, `>= 1`), draft-mapping Save guard, & enum fallback, `LivePreviewPane` renders a genuine scaled `1440px` 3-column desktop iframe, and `LiveDataSection` adds integer seed validation, empty-`chats` send guard, and modified-row highlights.
- **Phase 04 (`ADOC-01`–`ADOC-05`) — `[COMPLETED]`:**
  - Aligned `MEMORY.md` (`7` SQL tables, `403 ADMIN_ONLY` legacy public writes, `/api/admin/health` fields), `project/architecture/server-and-api.md` (`/api/admin/health` fields), `docs/api/http-and-edge-api.md` (`GET /api/admin/config`, response shapes, `If-Match` `409`, `400 INVALID_SEED`), `docs/reference/configuration.md` (all `11` shared popup controls + `200`/`2000` string caps), `docs/guides/cloudflare-deployment.md` (`window.sessionStorage` `'admin-v2-session'`), and `docs/development/testing.md` (`153` tests across `16` files).

---

## 3. Intentional Static / Read-Only Surfaces (Unchanged by Design)
- Public Messenger TopNav tabs (`Video`, `Friends`, `Marketplace`, `Gaming`), read-only chat threads (no public composer/WebRTC), static right panel accordions, and `windowsLight` `"DemoDesk"` mockups.
