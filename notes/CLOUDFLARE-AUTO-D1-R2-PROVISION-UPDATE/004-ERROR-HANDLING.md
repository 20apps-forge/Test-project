# `004-ERROR-HANDLING.md`
## Build-Time & Edge Runtime Error-Handling Registry (`CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE`)

---

## 1. Existing Error Handling Preserved (`Baseline 46`)
- **Fail-Closed Edge Admin Auth (`functions/api/[[path]].ts`):** `/api/admin/*` returns HTTP `503 ADMIN_AUTH_NOT_CONFIGURED` until `API_AUTH_TOKEN` is configured.
- **KV Optimistic Concurrency (`functions/api/kvStateStore.ts` & `src/core/apiEngine.ts`):** `KvRevisionConflictError` maps to HTTP `409 Conflict` (`KV_REVISION_CONFLICT`).
- **Neon HTTP Timeout & Fail-Closed Init (`functions/api/edgeDbAdapter.ts`):** `10,000ms` timeout and `503 STORAGE_INIT_FAILED` on corrupt/unreachable `DATABASE_URL`.
- **Non-Blocking Health Probe (`src/core/apiEngine.ts`):** `3,000ms` bounded `checkStorageHealthyNonBlocking()` outside `withMutationLock()`.

---

## 2. New Error-Handling & Resilience Guards Added in `CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE`

| Guard ID | Location | Trigger Condition | Exact Behavior |
| :--- | :--- | :--- | :--- |
| **`ERR-CF-AUTO-01`** | `scripts/cf-auto-provision.ts` | `CLOUDFLARE_API_TOKEN` or `CLOUDFLARE_ACCOUNT_ID` missing/empty | Logs `[cf-provision] Skipped (CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID not set)` and returns `{ status: 'skipped' }` with exit code `0` so local dev, CI, and non-Cloudflare builds never fail. |
| **`ERR-CF-AUTO-02`** | `scripts/cf-auto-provision.ts` | Cloudflare REST API v4 timeout or network/auth error (`15,000ms` per-request `AbortController`) | Catches fetch/HTTP error; if `CF_AUTO_PROVISION_STRICT=true`, exits non-zero with clear diagnostic message; by default (`CF_AUTO_PROVISION_STRICT !== 'true'`), logs a structured warning `[cf-provision] Warning: ... (continuing build with existing wrangler.toml)` so a transient Cloudflare API hiccup or scoped token permission does not break the static Vite/Wrangler build. |
| **`ERR-CF-AUTO-03`** | `scripts/cf-auto-provision.ts` | Race condition where D1 or R2 is created concurrently (`409 Conflict` / `"already exists"` error code) | Re-fetches the existing D1 database list or R2 bucket metadata and reuses the existing resource idempotently instead of failing. |
| **`ERR-CF-AUTO-04`** | `functions/api/r2StateStore.ts` | Concurrent edge isolate overwrite on standalone `APP_R2` (`remoteRev > expectedRev`) | Throws `KvRevisionConflictError`-compatible `R2RevisionConflictError` (`code = 'KV_REVISION_CONFLICT'`) which `apiEngine.ts:persistState()` maps cleanly to HTTP `409 Conflict`. |
| **`ERR-CF-AUTO-05`** | `functions/api/r2StateStore.ts` (`createD1WithR2BackupPersistence`) | Transient R2 put/get failure when `DB` (D1) is primary | D1 primary SQL commit succeeds first; R2 mirror write runs inside a `try / catch` so a transient R2 error never aborts a committed D1 transaction. Conversely, if D1 is empty on initial cold boot and R2 holds a prior backup snapshot, `load()` hydrates from the R2 backup and seeds D1 on the next save. |
| **`ERR-CF-AUTO-06`** | `wrangler.template.toml`, `.gitignore` & `scripts/cf-auto-provision.ts` | Cloudflare Pages `Wrangler configuration file (BETA)` mode wiping setup-wizard plain-text ENV variables when `/wrangler.toml` exists in Git prior to `npm run build` | `/wrangler.toml` is gitignored and omitted from Git; `scripts/cf-auto-provision.ts` auto-detects the Pages project name from `CF_PAGES_PROJECT_NAME` or `CF_PAGES_URL`, upgrades `CLOUDFLARE_API_TOKEN` & `API_AUTH_TOKEN` to encrypted `secret_text` secrets via `PATCH /pages/projects/{project}`, and generates `/wrangler.toml` from `/wrangler.template.toml` with `[vars]` only during provisioning. |
| **`ERR-CF-AUTO-07`** | `scripts/cf-auto-provision.ts` (`sanitizeCloudflareToken`, `sanitizeCloudflareAccountId`, `tryAutoRecoverAuthOrAccountId`) | Cloudflare API v4 returning `10000: Authentication error` due to `.env` quotes, `Bearer ` prefix, swapped variables, or mismatched Account ID / Zone ID | Strips outer quotes, inline comments, and `Bearer `/`Authorization:` prefixes from `CLOUDFLARE_API_TOKEN`, extracts 32-char hex Account IDs from URLs/quotes, auto-swaps accidentally reversed token/account variables, omits `Content-Type` on bodyless `GET` requests, and queries `GET /client/v4/accounts` on `10000: Authentication error` to auto-switch to the token's authorized Account ID (with `/user/tokens/verify` diagnostic hints if auth still fails). |
