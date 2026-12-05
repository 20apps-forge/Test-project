# `004` — Cloudflare Pages & Functions Error-Handling Registry

- **Locked Baseline:** [`Baseline 44`](../BASELINE/44_PRE_CLOUDFLARE_DEPLOY_BASELINE_FREEZE.md)

---

## 1. Existing Verified Edge & Panel Error Guards (Source-Verified)

| Layer | File & Line Proof | Current Verified Behavior |
| :--- | :--- | :--- |
| **Fail-Closed Edge Admin Auth** | `functions/api/[[path]].ts:116-120`, `src/core/apiEngine.ts:1761-1767` | Rejects `/api/admin/*` with `503 ADMIN_AUTH_NOT_CONFIGURED` until `API_AUTH_TOKEN` is set (unless `ALLOW_UNAUTHENTICATED_ADMIN=true`). |
| **Pre-Auth Rate Limiting & Timing-Safe Auth** | `src/core/apiEngine.ts:1772-1796` | Emits `429 RATE_LIMITED` after abusive auth failures and `401 UNAUTHORIZED` otherwise. |
| **CORS Origin Enforcement** | `src/core/apiEngine.ts:128-187`, `functions/api/[[path]].ts:218-238` | Strips wildcard `*` whenever `API_AUTH_TOKEN` is enabled; enforces explicit `CORS_ALLOWED_ORIGIN` + `Vary: Origin`. |
| **100 KB Streaming Payload Guard** | `src/core/apiEngine.ts:256-333` | Streams request body chunks via `ReadableStream` and immediately aborts >100 KB bodies with `413 PAYLOAD_TOO_LARGE`. |
| **D1 Batch Parameter Guard** | `src/core/db/sqlStateStore.ts:651, 677, 762, 835, 908` | Falls back safely before exceeding D1's `NOT IN` bind limit (`D1_MAX_PRUNE_BINDS = 90`). |
| **Edge Neon HTTP Timeout** | `functions/api/edgeDbAdapter.ts:135-169` | Enforces `10000ms` timeout via `Promise.race` + timer cleanup; invalid URLs return `503 STORAGE_INIT_FAILED`. |
| **Storage Health Probe** | `src/core/apiEngine.ts:1711-1755` | Runs non-blocking 3s timeout probe outside `withMutationLock()`; returns `503` if DB/KV fails. |
| **Admin V2 Error Boundary & Timeout** | `admin/src/main.tsx:9-11`, `admin/src/api.ts:81-123` | React `ErrorBoundary` catches render crashes; `AbortController` enforces 10s HTTP timeout (`408 TIMEOUT`). |
| **Manage Offline / Zip Limits** | `manage/zip.js:31-33, 98-189`, `manage/app.js:950-975` | Enforces `5000` entries, `20 MB`/entry, `50 MB` total, CRC-32 checks, path-traversal blocking, and blocks non-HTTP(S) preview URLs. |

---

## 2. Verified Error-Handling Gaps Addressed in Phases 01–02

1. **`CF-02` (`src/core/apiEngine.ts:742-782`) [Phase 01 — COMPLETED & VERIFIED]:** `persistState()` now inspects `err.code === 'KV_REVISION_CONFLICT'` and returns HTTP `409 Conflict` (`{ error, code: 'KV_REVISION_CONFLICT' }`) instead of generic `503 STORAGE_WRITE_FAILED` so concurrent Edge KV writes surface cleanly.
2. **`CF-05` (`admin/src/api.ts:47-66, 128-145`) [Phase 02 — COMPLETED & VERIFIED]:** `loadSavedApiBaseUrl()` falls back safely to non-secret `import.meta.env.VITE_API_BASE_URL` when `localStorage` is empty, and cross-origin `[NETWORK_ERROR]` now appends `(Verify Public API URL and CORS_ALLOWED_ORIGIN="<origin>")` whenever `targetOrigin !== window.location.origin`.
3. **`CF-03` (`manage/app.js:36-55`) [Phase 02 — COMPLETED & VERIFIED]:** `shouldExcludePath()` proactively filters `.dev.vars`, `.env`, `.env.*` (while preserving `.env.example`), `coverage/`, `build/`, `.DS_Store`, and `*.log` during Clean `.zip` export.

---

## বাংলা সারাংশ
Cloudflare Edge Functions, D1/KV/Neon অ্যাডাপ্টার, Admin V2 ও Manage প্যানেলে আগে থেকেই সব প্রধান এরর গার্ড (fail-closed auth, 100KB পেলোড লিমিট, 10s Neon টাইমআউট, D1 ৯০-বাইন্ড সেফটি, ZIP ক্রাপশন চেক) কাজ করছে। আগামী Phase 01–02-তে KV কনফ্লিক্ট `409`, Admin CORS ডায়াগনস্টিক মেসেজ, এবং Manage ZIP সিক্রেট ফিল্টারিং যোগ করা হবে।
