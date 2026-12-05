# `Baseline 46` — Pre-`CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE` Verified Baseline Freeze

- **Frozen At:** `2026-12-04T23:41:00-08:00`
- **Active Planning Track:** [`notes/CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE/`](../CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE/README.md) (`0 / 2` Phases Implemented — Pre-Update Baseline Freeze)
- **Matched Forensic Audit:** [`notes/031-CLOUDFLARE-AUTO-D1-R2-BUILD-PROVISIONING-FORENSIC-AUDIT-REPORT.md`](../031-CLOUDFLARE-AUTO-D1-R2-BUILD-PROVISIONING-FORENSIC-AUDIT-REPORT.md) (`CF-AUTO-01` – `CF-AUTO-05`)
- **Supersedes:** [`Baseline 45`](./45_POST_CLOUDFLARE_DEPLOY_BASELINE_FREEZE.md) (incorporates `WINDOWS-LIGHT-GLOBAL-ASSET-UPDATE`)

---

## 1. Live Verification State at `Baseline 46`

| Check / Command | Verified Result at Freeze |
| :--- | :--- |
| `npm run pages:sync` | **PASS** (`[pages:sync] Generated registries for 2 entry + 2 trg pages.`) |
| `npm test` | **PASS** (**`126 / 126` tests PASS** across `16` test suites, `0` failures) |
| `npm run lint` (`lint:app` + `lint:functions` + `lint:admin`) | **PASS** (`0` TypeScript errors across `src/`, `functions/`, and `admin/`) |
| `npm run build` & `npm run cf:build` | **PASS** (`dist/` built cleanly; `.wrangler/functions-dist/index.js` compiled with `0` `node:` imports) |
| `WINDOWS-LIGHT-GLOBAL-ASSET-UPDATE` | **VERIFIED** (`src/globalAsset/trgpages/windowsLight/photos/{bg.png,logo.png,icon.svg,device.svg,shield.svg,lock.svg,close.svg,reopen.svg}` loaded via `GLOBAL_ASSET_REGISTRY`, `windowsLight` favicon wired, `trgpages` back/cross-page buttons removed, `FloatingCardNoticeModel` locked to `fixed bottom-right` across all viewports) |

---

## 2. Locked Pre-Implementation State of Root Cloudflare Build & Edge Storage (`CF-AUTO-01` – `CF-AUTO-05`)

1. **`/wrangler.toml` (`26` lines):**
   - `name = "messenger-clone"`, `compatibility_date = "2026-11-29"`, `pages_build_output_dir = "dist"`.
   - `[[d1_databases]]` (`Lines 12–15`) is commented out with placeholder `database_id = "<your-d1-database-id>"`.
   - No `[[r2_buckets]]` binding block exists (`CF-AUTO-01`).
2. **`/package.json` (`70` lines):**
   - `"prebuild": "npm run pages:sync"`, `"build": "vite build"`, `"precf:build": "npm run pages:sync"`, `"cf:build": "vite build && wrangler pages functions build --outdir=.wrangler/functions-dist"`.
   - No build-time auto-provisioning script (`scripts/cf-auto-provision.ts` / `npm run cf:provision`) is wired into `prebuild` or `precf:build` (`CF-AUTO-02`).
3. **`/functions/api/[[path]].ts` (`290` lines):**
   - `CloudflarePagesEnv` (`Lines 17–30`) defines `DB?: D1Database`, `DATABASE_URL?: string`, `APP_STATE_KV?: KVNamespace`, and security variables, but has no `APP_R2?: R2BucketLike` binding (`CF-AUTO-03`).
   - Storage resolution (`Lines 177–260`) checks `DB -> DATABASE_URL -> APP_STATE_KV -> memory`, with no R2 state adapter (`functions/api/r2StateStore.ts`) or automatic D1+R2 snapshot backup (`CF-AUTO-04`).
4. **`/.env.example` (`24` lines) & `/docs/guides/cloudflare-deployment.md`:**
   - Do not yet document optional build-time `CLOUDFLARE_API_TOKEN` & `CLOUDFLARE_ACCOUNT_ID` zero-touch idempotent D1 + R2 auto-provisioning (`CF-AUTO-05`).
