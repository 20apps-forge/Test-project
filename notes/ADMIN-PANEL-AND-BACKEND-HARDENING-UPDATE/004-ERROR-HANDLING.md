# `004` — Error Handling Inventory & Planned Guards (`Baseline 62`)

> **Rule:** Tracks verified error guards currently active in `Baseline 62` plus new guards scheduled across Phases `01`–`04`.

---

## 1. Existing Verified Error Handling (`Baseline 62`)

| Surface | Module & Lines | Active Guard / Behavior |
| :--- | :--- | :--- |
| **Backend Auth & Transport** | `src/core/apiEngine.ts:1750-1858` | Fail-closed `503 ADMIN_AUTH_NOT_CONFIGURED`, timing-safe Bearer / `X-Api-Key` token comparison, auth failure & mutation rate limits (`429 RATE_LIMITED`), `100KB` streaming body limit (`413 PAYLOAD_TOO_LARGE`), `400 INVALID_JSON`, `503 STORAGE_UNHEALTHY`. |
| **Backend Config & Live Data Validation** | `src/App.Config.ts:670-1120`, `src/core/apiEngine.ts:1002-1450` | Unknown-key & `__proto__`/`constructor`/`prototype` key rejection, numeric delay bounds (`0..120000` & `500..60000`), `403 ADMIN_ONLY` on legacy public mutation paths, `404` on unknown IDs. |
| **Edge Persistence Optimistic Locking** | `functions/api/kvStateStore.ts:81-108`, `functions/api/r2StateStore.ts:110-141` | Isolate-level `_kvRev` / `expectedRev` & `_r2Rev` checks (`409 KV_REVISION_CONFLICT` / `R2_REVISION_CONFLICT`), atomic SQL rollback on persistence errors (`apiEngine.ts:926-933`). |
| **Admin V2 API Client & Gate** | `admin/src/api.ts:133-207`, `admin/src/components/ErrorBoundary.tsx` | `10s` `AbortController` timeout (`408 TIMEOUT`), `resolveSafeHttpBaseUrl`, CORS origin mismatch hint on `NETWORK_ERROR`, initial-restore `401`/`403` `sessionStorage` clear, React root `ErrorBoundary`. |
| **Admin V2 Input Guards** | `admin/src/components/ConfigSection.tsx:180-285`, `admin/src/components/LiveDataSection.tsx:236-278` | Map key duplicate/forbidden guards, numeric `isFinite` revert on blur, empty chat name & empty message/task title error callbacks (`onValidationError`). |

---

## 2. Implemented Error Guards (`4 / 4` Phases Complete)

| New Guard | Target Bug & Phase | Current Status / Behavior |
| :--- | :---: | :--- |
| **Explicit Seed & Missed-Call Rename Guard** | `ADMIN-BE-04` (**Phase 01 — `[COMPLETED]`**) | Rejects non-number / non-safe-integer `body.seed` in `POST /api/admin/chats/profiles` with `400 INVALID_SEED`; keeps missed-call `chat.lastMsg` synced on chat rename. |
| **Config Max String Length Bounds** | `ADMIN-BE-06` (**Phase 01 — `[COMPLETED]`**) | Enforces `<= 200` chars on `site.appName`, `popup.*Label`, `triggerTargetMap` triggers and `<= 2000` chars on page copy strings (`400 INVALID_APP_CONFIG`). |
| **Lock-Free External Profile Prefetch** | `ADMIN-BE-05` (**Phase 01 — `[COMPLETED]`**) | Executes `fetchRandomUsers` outside `mutationQueue` (for `/api/admin/chats/profiles`, `PATCH /api/admin/config`, `/rollback`, `/reset`, and cold-start `'auto'`) before entering `withMutationLock`. |
| **Multi-Tab Optimistic Config Conflict (`409`)** | `ADMIN-BE-07` (**Phase 02 — `[COMPLETED]`**) | Compares `If-Match` against live FNV-1a `configRevision` on `PATCH /api/admin/config`, `/reset`, and `/rollback`; returns `409 CONFIG_REVISION_CONFLICT` so two tabs never silently overwrite each other. |
| **Centralized Session Expiry & History Error Guard** | `ADMIN-UI-06` (**Phase 02 — `[COMPLETED]`**) | Clears `admin-v2-session` and returns cleanly to `AuthGate` on `401`/`403` across ALL Admin actions; throws/surfaces `fetchConfigHistory` errors instead of silent `null`. |
| **Static `/admin` & `/admin/assets/*` `404` Guards** | `ADMIN-BE-07`, `ADMIN-UI-07` (**Phase 02 — `[COMPLETED]`**) | Express prod returns `404 Admin UI is disabled` for `/admin*` when `ENABLE_ADMIN_STATIC` is false; Vite dev returns `404 Asset not found` for missing `/admin/assets/*` or file extensions. |
| **Cross-Section Dirty Save + `beforeunload` + Inline JSON & Range Validation** | `ADMIN-UI-01`–`03`, `ADMIN-UI-05` (**Phase 03 — `[COMPLETED]`**) | Prevents cross-section edit loss via diff PATCH + unified dirty tracking + `beforeunload`; shows live inline JSON syntax errors (`aria-invalid` + `role="alert"`) & numeric bounds (`500..60000`, `0..120000`, `>= 1`); blocks empty draft mapping Save; validates safe-integer `seed` in `LiveDataSection`; disables sending when `chats` is empty. |
