# `55_FULL_FORENSIC_CONTINUATION_BASELINE_FREEZE.md`
## Full Forensic Project Audit & Authoritative Continuation Baseline Freeze (`Baseline 55`)

- **Frozen Timestamp:** `2026-12-15T07:40:00-08:00`
- **Baseline Identifier:** **`Baseline 55`** *(Active Authoritative Continuation Baseline — Single Source of Truth)*
- **Supersedes:** [`54_POST_CLOUDFLARE_BUILD_READINESS_BASELINE_FREEZE.md`](./54_POST_CLOUDFLARE_BUILD_READINESS_BASELINE_FREEZE.md) & [`00_BASELINE_FREEZE.md`](./00_BASELINE_FREEZE.md)–[`53_PRE_CLOUDFLARE_FULL_AUDIT_BASELINE_FREEZE.md`](./53_PRE_CLOUDFLARE_FULL_AUDIT_BASELINE_FREEZE.md)
- **Audit Method:** 100% live filesystem, source-code, build-artifact, and CLI execution verification (**zero assumptions, zero guesswork**).
- **Verified Environment:** Node.js `v22.24.0` (`engines.node: >=22.12.0`), npm `10.9.9`, Vite `v8.4.0`, Wrangler `4.170.0`, TypeScript strict (`tsc --noEmit` across `app`, `functions`, and `admin`).

---

## ০. বাংলা সারসংক্ষেপ (Executive Summary — ডেভেলপার ও AI Agent-এর জন্য)

এখান থেকে প্রজেক্টের যেকোনো পরবর্তী আপডেট, নতুন ফিচার বা বাগফিক্স শুরু করার আগে এই **`Baseline 55`** ডকুমেন্টটি হলো প্রজেক্টের একমাত্র এবং চূড়ান্ত **Single Source of Truth**:

1. **৩টি সম্পূর্ণ আলাদা (Decoupled) ও Cloudflare Pages-Ready প্রজেক্ট সারফেস:**
   - **১) Public App + Edge Functions API (`/` ও `/api/*` — `messenger-clone`):**
     - ১০০% **Read-Only এবং Config-Driven**। পাবলিক পেজে কোনো ডাটাবেস রাইট বা এডিট কন্ট্রোল নেই (`POST`/`PATCH`/`DELETE` পাবলিক রুটে `403 ADMIN_ONLY` রিটার্ন করে)।
     - ফন্টএন্ড `dist/` (`31` ফাইল) এবং Cloudflare Worker `.wrangler/functions-dist/index.js` (`414,715` বাইট, **`0`** runtime `node:` বা `react` ইমপোর্ট)।
   - **২) Standalone Admin Control Center V2 (`admin/` — `messenger-clone-admin`):**
     - সম্পূর্ণ আলাদা **React 19 + Vite 8 + Tailwind CSS v4** অ্যাপ (`admin/dist/` `7` ফাইল, `src/`-এর সাথে ০ কাপলিং)।
     - `/api/admin/*` ও ইন-মেমরি `API_AUTH_TOKEN` দিয়ে সব Global Config, Page Config, Chats, Messages, Tasks, Profiles, Live Split Preview, এবং 1-Click Rollback History নিয়ন্ত্রণ করে।
     - সাইডবার ও এডিটর হেডারে exact page folder name (`ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`) দেখায়।
   - **৩) Standalone Page Manager (`manage/` — `page-manager`):**
     - ১০০% স্ট্যাটিক ব্রাউজার-ভিত্তিক JSON Manifest ও Clean `.zip` প্যাকেজ ম্যানেজার।
     - `src/`, `server.ts`, বা `functions/` থেকে `manage/`-এর সাথে **০ ইমপোর্ট**; এবং `dist/`, `.wrangler/functions-dist/`, ও Clean `.zip` এক্সপোর্টে `manage/`, `.env*` secrets, `.dev.vars`, এবং generated `wrangler.toml` সম্পূর্ণভাবে বাদ থাকে।
2. **Cloudflare Pages & Auto D1/R2 Build Readiness (`100%` ভেরিফায়েড):**
   - ৩টি প্রজেক্টেই (`root`, `admin/`, `manage/`) শুধু **`wrangler.template.toml`** ট্র্যাক করা আছে; জেনারেটেড `wrangler.toml` gitignored — ফলে Cloudflare Pages Pre-build কখনো Wrangler BETA mode চালু করে Dashboard-এর env var (`CLOUDFLARE_API_TOKEN`, `API_AUTH_TOKEN`, `VITE_API_BASE_URL`) মুছে ফেলবে না।
   - `scripts/cf-auto-provision.ts`: `POST /r2/buckets` দিয়ে R2 তৈরি করে, `GET -> Merge -> PATCH` দিয়ে Dashboard-এ আগে থেকে থাকা সব binding/var/secret রক্ষা করে, `10000: Authentication error`-এ auto-account recovery করে, এবং Pages sync ফেইল হলে স্পষ্ট non-fatal `[cf-provision] Warning:` দেখায়।
   - `scripts/cf-d1-init.ts`: root `wrangler.toml` না থাকলেও `npm run cf:d1:init` সরাসরি `.wrangler/state/v3/d1`-এ ৭টি SQL টেবিল তৈরি করে এবং অস্থায়ী config ফাইল অটো-ডিলিট করে।
   - `functions/api/[[path]].ts` ও `vite.config.ts`: nested `(d1, r2)` `WeakMap` cache ব্যবহার করে এবং `.env` ইম্পোর্টের বাড়তি `"..."`/`'...'` কোটেশন স্বয়ংক্রিয়ভাবে পরিষ্কার করে।
3. **বর্তমান লাইভ ভেরিফিকেশন স্ট্যাটাস (`Baseline 55` — ০ ওপেন বাগ):**
   - `npm run pages:sync` -> **PASS** (`2 entry + 2 trg pages`)
   - `npm run cf:d1:init` -> **PASS** (`7 commands executed successfully` -> `.wrangler/state/v3/d1`)
   - `node --check manage/app.js && node --check manage/zip.js` -> **PASS**
   - `npm test` -> **`129 / 129` PASS (`0` failures, `0` skipped)** across `16` test files
   - `npm run lint` -> **`0` TypeScript errors** (`lint:app`, `lint:functions`, `lint:admin`)
   - `npm run cf:build:all` -> **PASS** (`dist/` `681ms`, Worker `414,715 B`, `admin/dist/` `481ms`, `manage/` ready)

---

## 1. Live Measured Repository Metrics & Verification Gate Proof (`Baseline 55`)

| Metric / Verification Check | Exact Live Measured Value | Status |
| :--- | :--- | :---: |
| **Runtime Toolchain** | Node.js `v22.24.0` · npm `10.9.9` · Vite `v8.4.0` · Wrangler `4.170.0` | **VERIFIED** |
| **Total Source & Doc Files** *(excl. `node_modules`, `.git`, `dist`, `.wrangler`, `.aistudio`)* | **`606` files (`6,156,108` bytes)** pre-`55_*` (`607` files post-`55_*`) | **VERIFIED** |
| **Directory Breakdown** | `src/`: `129` · `functions/`: `6` · `admin/`: `35` · `manage/`: `27` · `scripts/`: `5` · `migrations/`: `1` · `public/`: `21` · `docs/`: `49` · `project/`: `15` · `notes/`: `319` *(pre-`55_*`)* | **VERIFIED** |
| **Wrangler Template Isolation** | Tracked: `wrangler.template.toml`, `admin/wrangler.template.toml`, `manage/wrangler.template.toml` · Generated `wrangler.toml` on disk: **`0`** (all 3 gitignored) | **VERIFIED** |
| **Lockfile Hygiene** | Canonical npm lockfiles: `package-lock.json` (`61,392 B`), `admin/package-lock.json`. *(Note: container-local `bun.lock` exists on disk but is explicitly gitignored in `.gitignore` line 14.)* | **VERIFIED** |
| **`npm run pages:sync`** | `[pages:sync] Generated registries for 2 entry + 2 trg pages.` | **PASS** |
| **`npm run cf:d1:init`** | `7 commands executed successfully` into `.wrangler/state/v3/d1` · `.wrangler/local-d1-init.toml` auto-removed · zero `.wrangler/.wrangler` | **PASS** |
| **`npm run cf:provision`** *(no CF creds)* | `[cf-provision] Skipped (CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID not set)` (exit `0`) | **PASS** |
| **`node --check manage/{app,zip}.js`** | Exit `0` (`0` syntax errors) | **PASS** |
| **`npm test`** (`16` files) | **`129 / 129` PASS (`0` fail, `0` skipped, `0` todo)** | **PASS** |
| **`npm run lint`** (`app` + `functions` + `admin`) | **`0` TypeScript errors** | **PASS** |
| **`npm run cf:build`** (Public + Worker) | `dist/`: **`31` files** (`681ms`, max JS chunk `vendor-react` `404.37 kB` `< 500 kB`) · `.wrangler/functions-dist/index.js`: **`414,715` bytes** (`0` runtime `node:` / `react` imports) | **PASS** |
| **`npm run cf:build:admin`** (Admin V2) | `admin/dist/`: **`7` files** (`481ms`, max JS chunk `vendor-react` `404.37 kB` `< 500 kB`) | **PASS** |
| **`npm run cf:build:manage`** (Manage) | `[page-manager] Static Cloudflare Pages output ready in .` (exit `0`) | **PASS** |
| **Production `dist/` Isolation** | `dist/admin`: absent · `dist/manage`: absent · `dist/assets/aistudio`: absent · `dist/_routes.json` (`61 B`) & `dist/_headers` (`1.2 KB`) present | **PASS** |

---

## 2. Exact Architecture & Codebase Map (Zero-Confusion Reference)

### A. Installed Self-Contained Page Packages (`src/pages/` — `2` Entry + `2` Target)
Generated registries live in `src/generated/pages.manifest.gen.ts` (Web-Standard / Worker-safe) and `src/generated/pages.ui.gen.ts` (React lazy UI map). **Never edit `src/generated/*` manually** — always edit `page.manifest.json` and run `npm run pages:sync`.

| Group | Folder Name | Exact `pageId` | `routeIds` | Isolated UI & Assets Paths |
| :--- | :--- | :--- | :--- | :--- |
| `entry` | `ChatsPage` | `facebook-messenger` | `["facebook-messenger"]` | `src/pages/entry/ChatsPage/` · `src/components/entryPages/ChatsPage/` · `src/globalAsset/entryPages/ChatsPage/` (`logo.webp`, `girl-01..12.jpg`) |
| `entry` | `InstagramEntryPage` | `instagram-direct` | `["instagram-direct"]` | `src/pages/entry/InstagramEntryPage/` · `src/components/entryPages/InstagramEntryPage/` |
| `trg` | `SupportPage` | `support-center` | `["support-help", "support-privacy", "support-account"]` | `src/pages/trg/SupportPage/` · `src/components/trgpages/SupportPage/` *(read-only; no back/cross-route buttons)* |
| `trg` | `windowsLight` | `windows-light-page` | `["windows-light"]` | `src/pages/trg/windowsLight/` · `src/components/trgpages/windowsLight/` · `src/globalAsset/trgpages/windowsLight/photos/` (`bg.png`, `logo.png`, `icon.svg`, `device.svg`, `shield.svg`, `lock.svg`, `close.svg`, `reopen.svg`; `0` `lucide-react` imports; `FloatingCardNoticeModel` pinned `fixed bottom-right`) |

### B. Shared Core Engine & Dual-Runtime API (`src/core/`, `server.ts`, `functions/api/`)
- **`src/core/apiEngine.ts`**: Zero-Node Web-Standard API engine shared identically by Express (`server.ts`) and Cloudflare Pages Functions (`functions/api/[[path]].ts`).
  - **Public Read-Only Endpoints:** `OPTIONS /api/*`, `GET`/`HEAD /api/health`, `GET /api/config` (`ETag`/`304`), `GET /api/chats`, `GET /api/chats/:id/messages`.
  - **Public Write Locks (`403 ADMIN_ONLY`):** `PATCH /api/config`, `POST /api/chats/profiles`, `POST /api/chats/:id/messages`, `PATCH /api/chats/:id/{read,mute}`, `/api/workspace/tasks*`.
  - **Admin Control Endpoints (Fail-Closed `503 ADMIN_AUTH_NOT_CONFIGURED` / `401 UNAUTHORIZED`):**
    - `GET`/`HEAD /api/admin/health`, `GET /api/admin/schema`
    - `PATCH /api/admin/config`, `GET /api/admin/config/history`, `POST /api/admin/config/rollback`, `POST /api/admin/config/reset`
    - `PATCH /api/admin/chats/:id`, `POST /api/admin/chats/profiles`, `GET`/`POST /api/admin/chats/:id/messages`, `DELETE /api/admin/chats/:id/messages/:msgId`, `PATCH /api/admin/chats/:id/{read,mute}`
    - `GET`/`POST /api/admin/tasks`, `PATCH`/`DELETE /api/admin/tasks/:id`
  - **Security & Limits:** Streaming `100 KB` cap (`413`), `415` JSON `Content-Type` enforcement, constant-time `API_AUTH_TOKEN`, pre-auth & mutating IP rate limiter (`429`), and `409 KV_REVISION_CONFLICT` mapping for R2/KV optimistic concurrency.
- **Database Schema (`src/core/db/schema.ts` & `migrations/0001_initial.sql`):**
  - `7` ANSI SQL tables: `app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`, `config_history`.
  - **Node.js Persistence (`server.ts` + `src/core/db/nodeDbAdapter.ts`):** `sqlite` (`node:sqlite`), `postgresql` (`pg` pool or `@neondatabase/serverless` HTTP), or `memory`.
  - **Cloudflare Edge 6-Tier Persistence (`functions/api/[[path]].ts`):**
    1. `DB` + `APP_R2` -> `cloudflare-d1+r2` *(nested `WeakMap<d1, WeakMap<r2, Map<secKey, ApiEngine>>>`; D1 primary + R2 mirror + cold empty-D1 failover)*
    2. `DB` only -> `cloudflare-d1`
    3. `DATABASE_URL` -> `postgresql` *(stateless Neon HTTP, `10s` timeout, `503 STORAGE_INIT_FAILED` on init error)*
    4. `APP_R2` only -> `cloudflare-r2` *(`_r2Rev` -> `409` conflict guard)*
    5. `APP_STATE_KV` -> `cloudflare-kv` *(`_kvRev` -> `409` conflict guard)*
    6. Fallback -> `memory`
  - **Env Sanitization (`functions/api/[[path]].ts` & `vite.config.ts`):** `sanitizeEnvString()` strips `.env`-imported surrounding quotes from `API_AUTH_TOKEN`, `CORS_ALLOWED_ORIGIN`, `DATABASE_URL`, `RATE_LIMIT_MAX_MUTATING_PER_MIN`, and boolean flags; `parseBuildFrameAncestors()` strips quotes from `ADMIN_FRAME_ANCESTORS` before rewriting `dist/_headers`.

### C. Build & Provisioning Automation (`scripts/`)
1. **`scripts/sync-pages.ts` (`npm run pages:sync`):** Scans `src/pages/{entry,trg}/*/page.manifest.json`, validates schemas, and regenerates `src/generated/pages.{manifest,ui}.gen.ts`.
2. **`scripts/cf-auto-provision.ts` (`npm run cf:provision` — hooked in `prebuild` & `precf:build`):**
   - Skips cleanly (exit `0`) when `CLOUDFLARE_API_TOKEN` or `CLOUDFLARE_ACCOUNT_ID` is unset.
   - Sanitizes token/account strings, detects swapped credentials, and auto-recovers from `10000: Authentication error` via `GET /client/v4/accounts`.
   - Idempotently creates (1st build: `POST /d1/database`, `migrations/0001_initial.sql`, `POST /r2/buckets` with `409`/`10004` handling) or reuses (2nd+ rebuilds) D1 & R2.
   - Syncs Pages project (`CF_PAGES_PROJECT_NAME` or auto-detected from `CF_PAGES_URL`) via `GET -> Merge -> PATCH` (`mergePagesDeploymentConfig`) preserving all pre-existing Dashboard bindings, `plain_text` vars, and `secret_text` secrets, with explicit non-fatal `[cf-provision] Warning:` logs on failure.
   - Dynamically generates gitignored `/wrangler.toml` from `/wrangler.template.toml` during the build.
3. **`scripts/cf-d1-init.ts` (`npm run cf:d1:init`):** Runs `migrations/0001_initial.sql` against local D1 using `execFileSync` with explicit `--persist-to .wrangler/state`, creating and removing ephemeral `.wrangler/local-d1-init.toml` when root `wrangler.toml` is absent.

### D. Standalone Sub-Apps (`admin/` & `manage/`)
- **`admin/` (`messenger-clone-admin`):** React 19 + Vite 8 + Tailwind CSS v4 (`admin/src/components/ui/*` flat Segoe UI design tokens, `--radius: 0rem`, dark/light theme, `Sidebar.tsx` exact `folderName` labels, `LivePreviewPane.tsx`, `ConfigSection.tsx`, `LiveDataSection.tsx`, `HistorySection.tsx`, `JsonInspectorSection.tsx`, `OverviewSection.tsx`, `ErrorBoundary.tsx`). Deployable via `admin/` root dir (`npm run build` -> `dist`) or `npm run cf:deploy:admin` (`--project-name messenger-clone-admin`).
- **`manage/` (`page-manager`):** Static zero-build browser tool (`manage/{index.html,app.js,zip.js,styles.css,_headers,package.json,wrangler.template.toml,schema/,docs/}`). Clean `.zip` export excludes `manage/`, `node_modules/`, `dist/`, `admin/node_modules/`, `admin/dist/`, `.wrangler/`, `.git/`, `data/`, `coverage/`, `build/`, `.DS_Store`, `.dev.vars`, `*.log`, `.env*` (preserving `.env.example`), and `wrangler.toml` (preserving `wrangler.template.toml`). Deployable via `manage/` root dir (output `.`) or `npm run cf:deploy:manage` (`--project-name page-manager`).

---

## 3. Complete Live-Verified Test Suite Inventory (`129 / 129` Passing Across `16` Files)

| # | Test File | Exact Count | Primary Verification Scope |
| :---: | :--- | :---: | :--- |
| 1 | `src/App.Config.test.ts` | `8` | Global `App.Config` resolution, strict patch validation, dynamic manifest IDs, `triggerTargetMap` replacement |
| 2 | `src/components/pageConfig.test.ts` | `4` | Per-page `page.config.tsx` resolution & pure-JSON defaults |
| 3 | `src/components/trgpages/windowsLight/windowsLight.test.ts` | `4` | `windowsLight` `globalAsset` media, favicon/icons, popups, and pinned notice layout |
| 4 | `src/core/apiClient.test.ts` | `3` | Read-only public client SDK, timeout clamping, zero public write helpers |
| 5 | `src/core/db/sqlStateStore.test.ts` | `12` | `db0` SQLite/Postgres/D1 persistence, cold restart, `100`-param D1 batch safety, `ping()` |
| 6 | `src/core/pageManifest.test.ts` | `4` | Strict `validatePageManifest`, prototype-pollution & array config guards |
| 7 | `src/core/workspaceStore.test.ts` | `7` | Workspace reducer, tabs, `Escape` handling, mobile `preserveMobileView` |
| 8 | `src/data/mockChats.test.ts` | `4` | `CHAT_LIST` (`9` conversations, Ahmed `#4`), filters, null-safe selectors |
| 9 | `src/data/profileGenerator.test.ts` | `5` | `10,000` USA girls names, deterministic seeds, `randomuser.me` parser validation |
| 10 | `src/globalAsset/globalAsset.test.ts` | `3` | `GLOBAL_ASSET_REGISTRY` media paths & disk integrity (`12` avatars + `windowsLight` assets) |
| 11 | `src/runner/entryRouting.test.ts` | `3` | Entry routing, popup config mapping, `ChatsPage` decoupling |
| 12 | `src/trgCore/trgRouting.test.ts` | `5` | Target registry manifest filtering, trigger mapping, `TrgPageRenderer` decoupling |
| 13 | `server.test.ts` | `26` | Express full-stack server, `403`/`401`/`503`/`429`/`413`/`304`, SQLite/Pg persistence, CSP |
| 14 | `functions/api/cloudflareApi.test.ts` | `20` | Pages Functions, 6-tier persistence (`D1+R2` nested WeakMap, `D1`, Neon, `R2` `409`, `KV` `409`), `cf-auto-provision.ts` (`POST /r2/buckets`, `GET`-Merge-`PATCH`, warnings, `10000` recovery), `cf-d1-init.ts`, `.env` quote sanitization |
| 15 | `scripts/manageApp.test.ts` | `14` *(1 suite)* | `/manage/` manifest validation, path traversal guard, Clean `.zip` secret & `wrangler.toml` exclusion, `manage/wrangler.template.toml` isolation |
| 16 | `scripts/adminApp.test.ts` | `7` | Standalone Admin V2 security, exact `folderName` sidebar/header, `ConfigSection`/`LiveDataSection` guards, `admin/wrangler.template.toml` isolation |
| **Total** | **`16` Test Files** | **`129` Tests** | **`129 / 129` PASS (`0` failures, `0` skipped)** |

---

## 4. Known Non-Blocking Operational Notes (Zero Hidden Surprises)
1. **Zero-Config Defaults to `memory`:** Without Node DB env vars (`DB_DRIVER`/`SQLITE_PATH`/`DATABASE_URL`) or Cloudflare bindings (`DB`, `APP_R2`, `DATABASE_URL`, `APP_STATE_KV`), API state runs in volatile memory.
2. **Fail-Closed `/api/admin/*`:** Cloudflare Pages Functions and Node production (`NODE_ENV=production`) return `503 ADMIN_AUTH_NOT_CONFIGURED` on `/api/admin/*` until `API_AUTH_TOKEN` is set (unless `ALLOW_UNAUTHENTICATED_ADMIN=true` is explicitly opted in).
3. **Wrangler Template Rule:** Never commit `/wrangler.toml`, `/admin/wrangler.toml`, or `/manage/wrangler.toml` to Git; always edit the corresponding `*.template.toml` file.
4. **Remote Cloudflare Deploy:** All local/CI builds (`cf:build:all`), Worker compilation, unit/integration tests, and local D1 initialization (`cf:d1:init`) are verified live; remote `wrangler pages deploy` requires your live Cloudflare credentials/dashboard connection.

---

## 5. Mandatory Continuation Protocol (How to Start the Next Update Safely)
For every future feature, update, or bugfix starting from **`Baseline 55`**:
1. **Lock to `Baseline 55`:** Reference `notes/BASELINE/55_FULL_FORENSIC_CONTINUATION_BASELINE_FREEZE.md` in your pre-update Scope Lock plan inside `notes/` **before** touching source code.
2. **Respect Core Architectural Boundaries (`AGENTS.md`):**
   - Keep `src/` Public pages 100% read-only & config-driven.
   - Keep all mutations inside `admin/` via `/api/admin/*` (never expose `API_AUTH_TOKEN` in `VITE_*`).
   - Keep `manage/` 100% isolated (`0` imports from `manage/` in `src/`, `server.ts`, or `functions/`).
   - Never manually edit `src/generated/*` or commit generated `wrangler.toml` files.
3. **Run the Full Verification Gate After Code Edits:**
   ```bash
   npm run pages:sync && npm test && npm run lint && npm run cf:build:all
   ```
   *(Run `npm run cf:d1:init` and `node --check manage/app.js manage/zip.js` as well whenever DB/migration or `manage/` files change.)*
4. **Sync Docs Immediately After Every Phase:** Update the active track's `003`/`004`/`005` logs in `notes/`, `project/changelog/phase-and-update-logs.md`, any affected `project/` & `docs/` files, and folder `MANIFEST.md`/`README.md` entries.
