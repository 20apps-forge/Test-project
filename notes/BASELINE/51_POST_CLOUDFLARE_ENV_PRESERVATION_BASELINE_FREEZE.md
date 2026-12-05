# `51_POST_CLOUDFLARE_ENV_PRESERVATION_BASELINE_FREEZE.md`
## Post-`CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE` (`Phase 03` — `CF-AUTO-06`) Verified Production Baseline Freeze (`Baseline 51`)

- **Frozen Timestamp:** `2026-12-05T03:37:00-08:00`
- **Supersedes:** [`50_POST_ADMIN_SIDEBAR_EXACT_PAGE_NAME_BASELINE_FREEZE.md`](./50_POST_ADMIN_SIDEBAR_EXACT_PAGE_NAME_BASELINE_FREEZE.md)
- **Completed Track:** [`notes/CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE/`](../CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE/README.md) (`Phase 01`, `Phase 02`, & `Phase 03` — `3 / 3` Phases Completed)

---

## 1. What Changed Between `Baseline 50` and `Baseline 51` (`CF-AUTO-06`)

1. **Setup-Wizard Environment Variable Preservation (`/wrangler.template.toml` & `/.gitignore`):**
   - Removed `/wrangler.toml` from Git tracking and replaced it with `/wrangler.template.toml` (adding `/wrangler.toml` to `/.gitignore` and `package.json` `"clean"`).
   - Because `/wrangler.toml` is absent when Cloudflare Pages Pre-build runs right after `git clone`, Cloudflare Pages no longer enters `Wrangler configuration file (BETA)` mode before `npm run build` starts and no longer wipes plain-text environment variables (`Build environment variables: (none found)`) entered in the initial setup wizard.
2. **Pages Project Auto-Detection, Secret Persistence & Dynamic `wrangler.toml` Generation (`/scripts/cf-auto-provision.ts`):**
   - Added `resolvePagesProjectName(env)` to resolve the active Cloudflare Pages project name from `CF_PAGES_PROJECT_NAME`, or automatically from `CF_PAGES_URL` (`https://<hash>.<project>.pages.dev` -> `<project>`), falling back to `'messenger-clone'`.
   - Updated `PATCH /accounts/{account_id}/pages/projects/{pagesProjectName}` to sync `env_vars` alongside `d1_databases` (`DB`) and `r2_buckets` (`APP_R2`), upgrading `CLOUDFLARE_API_TOKEN` and `API_AUTH_TOKEN` to encrypted `{ type: 'secret_text', value }` secrets and persisting non-secret variables as `{ type: 'plain_text', value }`.
   - Updated step 5 to dynamically generate `/wrangler.toml` from `/wrangler.template.toml` with `name = "<pagesProjectName>"`, `[[d1_databases]]`, `[[r2_buckets]]`, and `[vars]` (`CLOUDFLARE_ACCOUNT_ID`, etc.) so Cloudflare Pages Post-build binds `DB` + `APP_R2` immediately without deleting Dashboard variables.
3. **Regression Test Suite (`/functions/api/cloudflareApi.test.ts`):**
   - Expanded `CLOUDFLARE-AUTO-D1-R2-PROVISION Phases 01-03 (CF-AUTO-01..06)` to assert that `/wrangler.toml` is not present in the clean repo root while `/wrangler.template.toml` exists, verify `resolvePagesProjectName` auto-detection from `CF_PAGES_URL`, verify dynamic `wrangler.toml` generation with `[vars]`, and verify `secret_text` / `plain_text` `env_vars` patching.

---

## 2. Verified Command & Gate Results at `Baseline 51`

- **`npm run pages:sync`:** `[pages:sync] Generated registries for 2 entry + 2 trg pages.`
- **`npm test`:** **`128 / 128` tests PASS** (`0` failures across `16` test suites)
- **`npm run lint`:** **`0` errors** (`lint:app`, `lint:functions`, `lint:admin`)
- **`npm run build`:** PASS (`dist/` built cleanly; `/wrangler.toml` not created when credentials are unset)
- **`npm run cf:build`:** PASS (`✨ Compiled Worker successfully`)
