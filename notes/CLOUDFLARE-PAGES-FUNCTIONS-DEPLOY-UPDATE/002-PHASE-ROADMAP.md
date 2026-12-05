# `002` — 3-Phase Cloudflare Pages & Functions Roadmap

- **Locked Baseline:** [`Baseline 44`](../BASELINE/44_PRE_CLOUDFLARE_DEPLOY_BASELINE_FREEZE.md) (`122/122` tests PASS, `0` TS errors)
- **Total Phases:** `3` (`Phase 01` → `Phase 03`)
- **Total Covered Items:** `CF-01` – `CF-07` across **Public + Functions**, **Admin V2**, **Page Manager**, **Root CLI**, and **Docs**

---

## Dependency Graph

```text
Baseline 44 (Frozen, 122/122 tests PASS)
   │
   ▼
Phase 01: Public App Cache/CSP Headers, KV 409 Conflict Mapping & D1 SQL Migration
   │      [CF-01, CF-02, CF-04 (migrations + wrangler.toml)]
   ▼
Phase 02: Standalone Admin V2 & Page Manager Cloudflare Pages Hardening
   │      [CF-03, CF-05, CF-06]
   ▼
Phase 03: Root Multi-Project Cloudflare Scripts, Unified Deployment Docs & Baseline 45
   │      [CF-04 (package.json scripts), CF-07]
   ▼
Baseline 45 Freeze (Full 3-Surface Cloudflare Pages & Functions Production Ready)
```

---

## Phase 01 — Public App Cache/CSP Headers, KV 409 Conflict Mapping & D1 SQL Migration
- **Locked Findings:** `CF-01` (High), `CF-02` (High), `CF-04` (Part 1: D1 SQL migration + `wrangler.toml`)
- **Deliverables:**
  1. Update `public/_headers`: add `Cache-Control: no-store` on `/` and `/index.html`; add `/src/assets/*` `Cache-Control: public, max-age=86400`; keep secure default `X-Frame-Options: SAMEORIGIN`.
  2. Update `vite.config.ts` (`copy-unbundled-src-assets` `closeBundle`): support optional build-time `ADMIN_FRAME_ANCESTORS` env var so Cloudflare Pages multi-project deploys replace `X-Frame-Options: SAMEORIGIN` in `dist/_headers` with `Content-Security-Policy: frame-ancestors 'self' <origins>` automatically (zero change when unset).
  3. Update `src/core/apiEngine.ts` (`persistState`): map `KV_REVISION_CONFLICT` to HTTP `409 Conflict` (`KV_REVISION_CONFLICT`).
  4. Add `migrations/0001_initial.sql` (exact DDL from `src/core/db/schema.ts:22-84`) + update `wrangler.toml` D1 comments.
  5. Add regression tests in `functions/api/cloudflareApi.test.ts` (409 KV conflict HTTP test, D1 SQL parity against `schema.ts`, `dist/_headers` & no `404.html` SPA verification).
- **Risk Assessment:** Zero risk to existing UI or local dev server (`server.ts` already uses `ADMIN_FRAME_ANCESTORS`).

---

## Phase 02 — Standalone Admin V2 & Page Manager Cloudflare Pages Hardening
- **Locked Findings:** `CF-03` (Medium), `CF-05` (Medium), `CF-06` (Medium)
- **Deliverables:**
  1. **`admin/`:** Fix `admin/package.json` (`npx wrangler pages deploy dist`, add `cf:dev` & `clean`); add inline SVG favicon in `admin/index.html`; create non-secret `admin/.env.example` (`VITE_API_BASE_URL=`); update `admin/src/api.ts` to read optional `import.meta.env.VITE_API_BASE_URL` on empty storage and provide clear `CORS_ALLOWED_ORIGIN` guidance on cross-origin `[NETWORK_ERROR]`.
  2. **`manage/`:** Exclude `.dev.vars`, `.env` / `.env.*` (preserving `.env.example`), `coverage/`, `build/`, `.DS_Store` in `manage/app.js:shouldExcludePath()` + document in `manage/index.html`; update `manage/app.js:loadLiveDevRuntimeStatus()` to show `standalone · cloudflare-pages` when running outside `/manage`; align `manage/wrangler.toml` `compatibility_date = "2026-11-29"`; upgrade `manage/_headers` (`Permissions-Policy`, `/`, `/index.html` `no-store`, `/styles.css`, `/app.js`, `/zip.js`, `/docs/*`, `/schema/*`); add `<meta name="description">` & inline favicon in `manage/index.html`; add `cf:dev` to `manage/package.json`.
  3. Extend `scripts/adminApp.test.ts` & `scripts/manageApp.test.ts`.
- **Risk Assessment:** Zero breaking change; Admin UI visual design & Manage ZIP compatibility stay 100% preserved.

---

## Phase 03 — Root Multi-Project Cloudflare Scripts, Unified Deployment Docs & Baseline 45
- **Locked Findings:** `CF-04` (Part 2: root `package.json`), `CF-07` (Low)
- **Deliverables:**
  1. Update root `package.json`: add `cf:build:admin`, `cf:dev:admin`, `cf:deploy:admin`, `cf:build:manage`, `cf:dev:manage`, `cf:deploy:manage`, `cf:build:all`, `cf:d1:init`, and include `admin/dist` in `clean`.
  2. Update `.env.example` with non-secret build/runtime variable clarity (`ADMIN_FRAME_ANCESTORS` works for both Node runtime & `dist/_headers` build).
  3. Create `docs/guides/cloudflare-deployment.md` (3-project deployment guide for Public+Functions, Admin V2, Manage + D1/KV/Neon + Auth/CORS/CSP); sync `docs/getting-started/quickstart.md`, `docs/reference/compatibility.md`, `docs/guides/{MANIFEST,README}.md`, `admin/CLOUDFLARE-DEPLOY.md`, `manage/CLOUDFLARE-DEPLOY.md`, and `project/` docs.
  4. Run full verification (`npm run pages:sync && npm test && npm run lint && npm run cf:build:all && node --check manage/app.js manage/zip.js`) + Playwright spot check (`/` and `/admin/`) + freeze **`Baseline 45`**.

---

## বাংলা / Banglish রোডম্যাপ সারাংশ
- **Phase 01:** Public `_headers` (`no-store` HTML, `/src/assets/*`, অপশনাল বিল্ড-টাইম `ADMIN_FRAME_ANCESTORS` CSP), KV `409` কনফ্লিক্ট রেসপন্স, এবং `migrations/0001_initial.sql` (D1) যুক্ত করা হবে।
- **Phase 02:** `admin/`-এ `npx wrangler`, `cf:dev`, `VITE_API_BASE_URL`, favicon, ও CORS এরর গাইড এবং `manage/`-এ `.dev.vars`/`.env` এক্সক্লুশন, `_headers` হার্ডেনিং ও স্ট্যান্ডঅ্যালোন রানটাইম স্টেটাস ঠিক করা হবে।
- **Phase 03:** রুট `package.json`-এ সব Cloudflare স্ক্রিপ্ট (`cf:build:all`, `cf:build:admin`, `cf:build:manage`, `cf:d1:init`), সম্পূর্ণ ডকুমেন্টেশন সিঙ্ক, ফুল টেস্ট+বিল্ড ভেরিফিকেশন এবং `Baseline 45` ফ্রিজ করা হবে।
