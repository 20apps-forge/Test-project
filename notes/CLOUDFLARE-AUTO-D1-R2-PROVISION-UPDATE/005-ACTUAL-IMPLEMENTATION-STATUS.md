# `005-ACTUAL-IMPLEMENTATION-STATUS.md`
## Ground-Truth Implementation Status (`CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE`)

- **Active Authoritative Baseline:** [`notes/BASELINE/47_POST_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md`](../BASELINE/47_POST_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md)
- **Active Stage:** `All 2 / 2 Phases Completed & Frozen at Baseline 47`

---

## 1. Verified Working Features at `Baseline 47`
- **Public App (`/`) & Edge Functions (`/api/*`):** Pure read-only public views (`ChatsPage`, `InstagramEntryPage`, `SupportPage`, `WindowsLightPage` with `globalAsset` `bg.png`, `logo.png`, `icon.svg`, popup icons, and fixed bottom-right `FloatingCardNoticeModel`).
- **Idempotent Build-Time Cloudflare D1 & R2 Auto-Provisioner (`CF-AUTO-01`, `CF-AUTO-02` — Verified):**
  - `/scripts/cf-auto-provision.ts` wired into `npm run cf:provision`, `prebuild`, and `precf:build` in `/package.json`.
  - When `CLOUDFLARE_API_TOKEN` & `CLOUDFLARE_ACCOUNT_ID` are absent, logs `[cf-provision] Skipped` and exits `0`.
  - When `CLOUDFLARE_API_TOKEN` & `CLOUDFLARE_ACCOUNT_ID` are set: checks existing D1 (`GET /d1/database?name=messenger-db`) and R2 (`GET /r2/buckets/messenger-clone-r2`) first; creates and initializes `migrations/0001_initial.sql` only on the 1st build, reuses existing D1 `uuid` and R2 bucket on all subsequent rebuilds, patches Pages project bindings if present, and updates `/wrangler.toml` between `# BEGIN AUTO-PROVISIONED BINDINGS` and `# END AUTO-PROVISIONED BINDINGS`.
- **Edge R2 State Store & D1+R2 Automatic Backup Mirror (`CF-AUTO-03`, `CF-AUTO-04` — Verified):**
  - `/functions/api/r2StateStore.ts` (`createR2StateStore`, `createD1WithR2BackupPersistence`, `isR2BucketLike`, `R2RevisionConflictError` with `0` `node:` imports).
  - `/functions/api/[[path]].ts` supports `DB + APP_R2` dual mode (`storageLabel: 'cloudflare-d1+r2'`, D1 primary SQL + R2 JSON backup mirror + cold empty-D1 recovery from R2) and standalone `APP_R2` (`storageLabel: 'cloudflare-r2'`).
  - Edge persistence precedence: `DB + APP_R2` (`cloudflare-d1+r2`) -> `DB` (`cloudflare-d1`) -> `DATABASE_URL` (`postgresql`) -> `APP_R2` (`cloudflare-r2`) -> `APP_STATE_KV` (`cloudflare-kv`) -> `memory`.
- **Automated Test Suite (`CF-AUTO-05` — Verified):** `127 / 127` unit & integration tests PASS across `16` test suites (including `CLOUDFLARE-AUTO-D1-R2-PROVISION Phases 01-02 (CF-AUTO-01..05)` in `functions/api/cloudflareApi.test.ts`).

---

## 2. Completed Items in `CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE` (`2 / 2` Phases Done)
- [x] **`CF-AUTO-01` (`Phase 01` — Completed):** Managed auto-provisioned `[[d1_databases]]` (`DB`) and `[[r2_buckets]]` (`APP_R2`) block markers in `/wrangler.toml`.
- [x] **`CF-AUTO-02` (`Phase 01` — Completed):** Idempotent build-time Cloudflare REST API v4 provisioner `/scripts/cf-auto-provision.ts` wired into `/package.json` (`cf:provision`, `prebuild`, `precf:build`) and documented in `/.env.example`.
- [x] **`CF-AUTO-03` (`Phase 01` — Completed):** Edge R2 state store & D1+R2 automatic backup mirror `/functions/api/r2StateStore.ts`.
- [x] **`CF-AUTO-04` (`Phase 01` — Completed):** `APP_R2` binding integration in `/functions/api/[[path]].ts` and `ApiStorageMode` union in `/src/core/apiEngine.ts`.
- [x] **`CF-AUTO-05` (`Phase 02` — Completed):** Automated tests in `/functions/api/cloudflareApi.test.ts` (1st-build create vs. 2nd-build reuse + R2/D1+R2 runtime tests), docs sync (`/docs/guides/cloudflare-deployment.md`), and `Baseline 47` freeze.
