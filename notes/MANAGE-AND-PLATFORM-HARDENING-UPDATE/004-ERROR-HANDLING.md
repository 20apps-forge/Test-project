# `004` — Error Handling Inventory & Planned Guards (`Baseline 61`)

> **Rule:** Tracks all currently verified error guards in runtime code plus new error handling scheduled across Phases `01`–`05`.

---

## 1. Existing Verified Error Handling in Codebase (`Baseline 61`)

| Surface | Module & Lines | Active Guard / Behavior |
| :--- | :--- | :--- |
| **`/manage/` Portal** | `manage/app.js:2-16, 27-67`, `manage/zip.js:196-265` | `normalizeSafeRelativePath` blocks null bytes, leading `/`, empty segments, `.` & `..` traversal; `shouldExcludePath` filters `.dev.vars`, `.env*` (keeping `.env.example`), `wrangler.toml`, `coverage/`, `build/`, `.DS_Store`, `*.log`, nested `*/node_modules/`, `{manage,admin}/.wrangler/`, `.aistudio/`, `public/assets/aistudio/`, and `*.sqlite`/`*.db*`; `writeZip()` rejects `> 65535` entries or `>= 0xffffffff` ZIP32 offsets/sizes (**Phase 02 active**). |
| **`/manage/` Manifest & Rollback** | `manage/app.js:157-232, 815-915` | Strict schema checks (`schemaVersion: 1`, slug regex, unknown meta/assets keys, `hasForbiddenKeyDeep` prototype guard); `installPageEntries()` skips `shouldExcludePath()` files, enforces `export default` + zero `node:*` imports in `Page.tsx`, cleans stale `targetPrefix` files before install, and restores backups/rolls back `session.files` & `session.added` if `regenerateCodegenFiles()` aborts (**Phase 02 active**). |
| **`/manage/` Detail Editor** | `manage/app.js:448-455, 541-638` | Validates finite numbers, strict `'true'|'false'` booleans, valid JSON arrays with prototype checks, non-empty strings, explicit `null` type lock (`type: 'null'` / `.badge-null` + `applyFlatEdit()` `null` defense), in-place `#detail-val-${idx}` cell restoration on `blur`/`Enter`/`Escape` (zero `#pageDetailBody` rebuild race), and non-empty required `meta.{title,label,description}` before committing (**Phase 01 active**). |
| **`/manage/` Runtime Health & Delete Session** | `manage/app.js:706-727, 949-962` | `loadLiveDevRuntimeStatus()` resolves `storageMode` cleanly or reports `'api-online'`/`'api-degraded'` without fabricating `'memory'`; `doDeletePage()` clears deleted prefix entries from `session.modifiedFiles`, deletes matching compatibility barrels (`src/{entryPages,trgpages}/<Folder>.tsx`), and omits session-added pages from `session.removed` (**Phase 01 active**). |
| **Backend API Engine** | `src/core/apiEngine.ts:1760-1855` | Fail-closed `503 ADMIN_AUTH_NOT_CONFIGURED` when admin auth required without `API_AUTH_TOKEN`, timing-safe Bearer comparison, auth failure & mutation rate limits (`429`), storage ping `503 STORAGE_UNHEALTHY`, `409 KV_REVISION_CONFLICT`. |
| **Admin V2** | `admin/src/api.ts`, `admin/src/components/ErrorBoundary.tsx` | `10s` timeout abort, `resolveSafeHttpBaseUrl`, `CORS_ALLOWED_ORIGIN` hint on cross-origin `TypeError`, auto-clears `sessionStorage` on `401`/`403`, React root `ErrorBoundary`. |
| **Public App** | `src/core/apiClient.ts`, `src/components/shared/ErrorBoundary.tsx`, `src/components/trgpages/windowsLight/audioResolver.ts` | `8s` fetch timeout, HTTP error parsing, top-level React `ErrorBoundary`, Cloudinary audio fallback + `AutoplayBlocked` silent catch (`user-action` unlock), PRNG avatar fallback on `randomuser.me` failure. |
| **Cloudflare Provisioning** | `scripts/cf-auto-provision.ts` | Token/account sanitization, HTTP `10000` auth auto-recovery, `10006`/`10004` idempotency, non-fatal `CF_AUTO_PROVISION_STRICT` toggle (`false` default), branch-scoped `production`/`preview` Pages PATCH isolation, and masked `secret_text` preservation (`INFRA-02` **Phase 05 active**). |

---

## 2. Planned Error Guards Status (`5 / 5` Phases Completed)

| Guard | Target Phase | Verified Behavior |
| :--- | :---: | :--- |
| **Cross-Env Cloudflare Secret Preservation (`INFRA-02`)** | **Phase 05 (`Completed`)** | `resolvePagesTargetEnvironments()` scopes Cloudflare Pages `PATCH` to only the active deployment environment (`production` or `preview` from `CF_PAGES_BRANCH`), and `mergePagesDeploymentConfig()` skips overwriting `env_vars` whenever any masked `secret_text` key is absent from current build `env` while still attaching `DB` & `APP_R2` bindings. |
