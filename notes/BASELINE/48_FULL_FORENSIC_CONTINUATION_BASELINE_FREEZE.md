# `48_FULL_FORENSIC_CONTINUATION_BASELINE_FREEZE.md`
## Full Forensic Project Audit & Authoritative Continuation Baseline Freeze (`Baseline 48`)

- **Frozen Timestamp:** `2026-12-05T00:23:00-08:00`
- **Baseline Identifier:** **`Baseline 48`** *(Active Authoritative Continuation Baseline)*
- **Supersedes:** [`47_POST_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md`](./47_POST_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md) & [`00_BASELINE_FREEZE.md`](./00_BASELINE_FREEZE.md)–[`46_PRE_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md`](./46_PRE_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md)
- **Audit Scope:** 100% Live Source-Code Verified across all `3` application surfaces (`Public App + Edge Functions`, `Standalone Admin Control Center V2`, and `Standalone Page Manager`), all `16` test suites (`127 / 127` passing tests), all `607` source & documentation files (`5,788,842` bytes), and all production build artifacts (`dist/`, `.wrangler/functions-dist/`, `admin/dist/`).

---

## ০. বাংলা সারসংক্ষেপ (Bangle Executive Summary for Developers & AI Agents)

ভবিষ্যতে যেকোনো নতুন ফিচার, আপডেট বা বাগফিক্স শুরু করার আগে এই **`Baseline 48`** ডকুমেন্টটি হলো প্রজেক্টের একক ও চূড়ান্ত **Single Source of Truth**:
1. **৩টি সম্পূর্ণ আলাদা ও Cloudflare-Ready সারফেস:**
   - **Public App + Edge API (`/` ও `/api/*` — প্রজেক্ট রুট `messenger-clone`):** ১০০% Read-Only এবং Config-Driven। পাবলিক ইউজাররা কখনোই ডাটাবেস বা কনফিগ মিউটেট করতে পারে না (`POST/PATCH/DELETE` পাবলিক রুটে `403 ADMIN_ONLY` রিটার্ন করে)।
   - **Standalone Admin Control Center V2 (`admin/` — `messenger-clone-admin`):** React 19 + Vite 8 + Tailwind CSS v4 ভিত্তিক সম্পূর্ণ ডিকাপলড অ্যাডমিন প্যানেল যা `/api/admin/*` এন্ডপয়েন্ট ও ইন-মেমরি `API_AUTH_TOKEN` ব্যবহার করে কনফিগ, পেজ প্রপস, চ্যাট, মেসেজ, প্রোফাইল ও টাস্ক নিয়ন্ত্রণ করে।
   - **Standalone Page Manager (`manage/` — `page-manager`):** ১০০% ব্রাউজার-ভিত্তিক অফলাইন JSON ম্যানিফেস্ট ও `.zip` প্যাকেজ ম্যানেজার। `src/`, `server.ts`, বা `functions/`-এর কোনো ফাইল `manage/` থেকে কিছু ইমপোর্ট করে না এবং প্রোডাকশন বিল্ড বা ক্লিন `.zip` এক্সপোর্টে `manage/` সম্পূর্ণভাবে বাদ থাকে।
2. **অটোমেটিক ও ইডেমপোটেন্ট Cloudflare D1 + R2 বিল্ড প্রভিশনিং (`scripts/cf-auto-provision.ts`):**
   - বিল্ডের সময় `CLOUDFLARE_API_TOKEN` ও `CLOUDFLARE_ACCOUNT_ID` সেট থাকলে ১ম বিল্ডে স্বয়ংক্রিয়ভাবে D1 ডাটাবেস (`messenger-db` + `migrations/0001_initial.sql`-এর ৭টি টেবিল) ও R2 বাকেট (`messenger-clone-r2`) তৈরি করে এবং `wrangler.toml`-এ `DB` ও `APP_R2` বাইন্ড করে।
   - ২য় বা পরবর্তী সকল রিবিল্ডে আগে তৈরি হওয়া D1 `uuid` ও R2 বাকেট খুঁজে পেয়ে সরাসরি **Reuse** করে (কোনো ডুপ্লিকেট তৈরি করে না)।
3. **নির্ভুল ভেরিফিকেশন স্ট্যাটাস (`Baseline 48`):**
   - `npm run pages:sync` -> `2 entry + 2 trg pages`
   - `npm test` -> **`127 / 127` PASS (`0` failures)** across `16` test files
   - `npm run lint` -> **`0` TypeScript errors** (`lint:app`, `lint:functions`, `lint:admin`)
   - `npm run cf:build:all` -> **PASS** (`dist/` `31` files, `.wrangler/functions-dist/index.js` `413,811 B` with `0` `node:` imports, `admin/dist/` `7` files)

---

## 1. Live Repository Metrics & Build Gate Proof (`Baseline 48`)

| Metric / Verification Gate | Exact Live Verified Value |
| :--- | :--- |
| **Total Tracked Source & Doc Files** (excluding `node_modules`, `.git`, `dist`, `.wrangler`) | **`607` files (`5,788,842` bytes)** |
| **Directory File Breakdown** | `src/`: `129` files · `functions/`: `6` files · `scripts/`: `4` files · `migrations/`: `1` file · `admin/`: `35` files (`src`+config) · `manage/`: `27` files · `docs/`: `49` files · `project/`: `15` files · `notes/`: `294` files (pre-`48_*`) |
| **Total Markdown Documentation Files** | `378` `.md` files (pre-`48_*`) / `379` `.md` files (post-`48_*`) |
| **`npm run pages:sync`** | `[pages:sync] Generated registries for 2 entry + 2 trg pages.` |
| **`npm run cf:provision`** (without CF env credentials) | `[cf-provision] Skipped (CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID not set)` (exit `0`) |
| **`npm test`** (`16` test suites) | **`127 / 127` tests PASS (`0` failures, `0` skipped)** |
| **`npm run lint`** (`lint:app` + `lint:functions` + `lint:admin`) | **`0` errors** (`tsc --noEmit` + `tsc -p functions/tsconfig.json --noEmit` + `npm --prefix admin run typecheck`) |
| **`npm run cf:build`** (Public `dist/` + Cloudflare Worker) | **`dist/`: `31` files** (`669ms`, max JS chunk `404.37 kB` `< 500 kB`) · **`.wrangler/functions-dist/index.js`: `413,811` bytes** (`0` `node:` imports) |
| **`npm run cf:build:admin`** (Standalone Admin V2 `admin/dist/`) | **`admin/dist/`: `7` files** (`440ms`, max JS chunk `404.37 kB` `< 500 kB`) |
| **`npm run cf:build:manage` & `node --check manage/{app,zip}.js`** | **PASS** (exit `0`, `[page-manager] Static Cloudflare Pages output ready in .`) |

---

## 2. Exact Architecture & Directory Map (Zero-Confusion Reference)

### A. Root Public Application & Shared Core (`src/`)
- **`src/App.Config.ts`**: Central JSON-serializable runtime configuration (`schemaVersion: 1`, `GLOBAL_APP_CONFIG`, `resolveGlobalAppConfig()`, `validateAppConfigPatch()`). All allowed page IDs (`ALLOWED_PAGE_CONFIG_IDS`) are derived dynamically from `PAGE_MANIFESTS`.
- **`src/generated/pages.manifest.gen.ts` & `src/generated/pages.ui.gen.ts`**: Auto-generated by `npm run pages:sync` (`scripts/sync-pages.ts`) from `src/pages/{entry,trg}/*/page.manifest.json`. **Never edit `src/generated/*` manually**—always edit `page.manifest.json` and run `npm run pages:sync`.
- **Installed Entry Pages (`2` active packages in `src/pages/entry/`):**
  1. **`ChatsPage` (`pageId: "facebook-messenger"`):**
     - Package: `src/pages/entry/ChatsPage/{page.manifest.json,Page.tsx,assets/}`
     - Isolated UI/Layout/Sections: `src/components/entryPages/ChatsPage/{page.config.tsx,entryPopup.tsx,layout/,sections/,ui/}`
     - Global Assets: `src/globalAsset/entryPages/ChatsPage/photos/{logo.webp,girl-01.jpg..girl-12.jpg}`
  2. **`InstagramEntryPage` (`pageId: "instagram-direct"`):**
     - Package: `src/pages/entry/InstagramEntryPage/{page.manifest.json,Page.tsx,assets/}`
     - Isolated UI/Sections: `src/components/entryPages/InstagramEntryPage/{page.config.tsx,entryPopup.tsx,ui/}`
- **Installed Target Pages (`2` active packages in `src/pages/trg/`):**
  1. **`SupportPage` (`pageId: "support-center"`, `routeIds: ["support-help", "support-privacy", "support-account"]`):**
     - Package: `src/pages/trg/SupportPage/{page.manifest.json,Page.tsx,assets/}`
     - Isolated UI/Popup: `src/components/trgpages/SupportPage/{page.config.tsx,trgPopup.tsx,ui/}`
     - Navigation Note: Self-contained read-only support view—contains **no** `"Back to Entry"` button and **no** cross-page target route switcher tabs.
  2. **`windowsLight` (`pageId: "windows-light-page"`, `routeIds: ["windows-light"]`):**
     - Package: `src/pages/trg/windowsLight/{page.manifest.json,Page.tsx,assets/}`
     - Isolated UI/Popup/NoticeModels: `src/components/trgpages/windowsLight/{page.config.tsx,trgPopup.tsx,backgroundResolver.ts,sections/NoticeModels.tsx,ui/,windowsLight.test.ts}`
     - Global Assets (`src/globalAsset/trgpages/windowsLight/photos/` — `8` verified asset files):
       - `bg.png` (`94,857` bytes, `1906x946` PNG downloaded from `res.cloudinary.com/qunqg4us/image/upload/f_auto/q_auto/f24.png`, loaded via `GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.photos.bg` with `data-bg-source="globalAsset-builtin"`)
       - `logo.png` (`178` bytes, 4-tile PNG logo)
       - `icon.svg` (`343` bytes, 4-tile SVG icon used for `<link rel="icon">` dynamic favicon on `WindowsLightPage` mount with unmount restore, plus brand badges across popups and `FloatingCardNoticeModel`)
       - `device.svg` (`325` bytes), `shield.svg` (`275` bytes), `lock.svg` (`288` bytes), `close.svg` (`241` bytes), `reopen.svg` (`273` bytes) — all popup and notice icons loaded from `GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.photos` (`0` `lucide-react` imports in `windowsLight`).
     - Layout & Navigation Lock:
       - `BottomBarNoticeModel` & `WindowsLightPage` have **no** `"General Support"` or `"Back"` cross-page routing buttons.
       - `FloatingCardNoticeModel` (`NoticeModels.tsx`) is locked to `fixed bottom-[46px] right-3 sm:bottom-[50px] sm:right-4 z-30 w-[196px] sm:w-[228px]` with centered `flex-col` layout so it remains pinned to the bottom-right corner on all viewports (`1440x900`, `900x800`, `390x844`) and never drops below the main popup.

### B. Shared API Engine, Multi-DB SQL Core & Edge/Node Adapters
- **`src/core/apiEngine.ts`**: Zero-`node:` Web Standard API engine (`createApiEngine`) shared by Express (`server.ts`) and Cloudflare Pages Functions (`functions/api/[[path]].ts`).
  - `ApiStorageMode`: `'memory' | 'cloudflare-kv' | 'cloudflare-r2' | 'sqlite' | 'postgresql' | 'cloudflare-d1' | 'cloudflare-d1+r2' | 'custom'`.
  - Enforces streaming `100 KB` payload cap (`413 PAYLOAD_TOO_LARGE`), `415 UNSUPPORTED_MEDIA_TYPE`, constant-time `API_AUTH_TOKEN` verification (`401 UNAUTHORIZED`), fail-closed `/api/admin/*` when unconfigured (`503 ADMIN_AUTH_NOT_CONFIGURED`), pre-auth brute-force + mutating rate limits (`429 RATE_LIMITED`), `ETag` / `If-None-Match` (`304 Not Modified`), non-blocking `3000ms` health ping, and `409 Conflict` (`KV_REVISION_CONFLICT`) mapping for both `KvRevisionConflictError` and `R2RevisionConflictError`.
- **`src/core/db/schema.ts` & `src/core/db/sqlStateStore.ts` & `migrations/0001_initial.sql`**:
  - `7` ANSI-compatible relational tables (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`, `config_history`).
  - Uses atomic transactions (`BEGIN IMMEDIATE` on SQLite, `BEGIN` with pinned `txClient` on Postgres, `sqlFn.transaction()` on Neon HTTP, and single `d1.batch()` with `INSERT ... ON CONFLICT DO UPDATE` + differential `NOT IN` pruning `<= 90` binds/table on Cloudflare D1).
- **`functions/api/[[path]].ts`, `functions/api/edgeDbAdapter.ts`, `functions/api/r2StateStore.ts`, `functions/api/kvStateStore.ts`**:
  - 6-tier Cloudflare Edge persistence precedence:
    1. `DB` + `APP_R2` -> **`cloudflare-d1+r2`** (`createD1WithR2BackupPersistence`: D1 SQL primary + non-fatal R2 JSON backup mirror on every save + automatic cold empty-D1 recovery from R2)
    2. `DB` only -> **`cloudflare-d1`** (`createD1Persistence`)
    3. `DATABASE_URL` -> **`postgresql`** (`createNeonPersistence` with `10s` `AbortController` timeout; fails closed with `503 STORAGE_INIT_FAILED` on init error)
    4. `APP_R2` only -> **`cloudflare-r2`** (`createR2StateStore` with `_r2Rev` `R2RevisionConflictError` -> HTTP `409`)
    5. `APP_STATE_KV` -> **`cloudflare-kv`** (`createKvStateStore` with `_kvRev` `KvRevisionConflictError` -> HTTP `409`)
    6. Fallback -> **`memory`**
- **`scripts/cf-auto-provision.ts`**:
  - Hooked into `npm run cf:provision`, `prebuild`, and `precf:build` in `package.json`.
  - When `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are set in build env vars:
    - **1st Build:** Creates D1 (`CF_D1_DATABASE_NAME`, default `messenger-db`), runs `migrations/0001_initial.sql`, creates R2 (`CF_R2_BUCKET_NAME`, default `messenger-clone-r2`), patches Pages project (`CF_PAGES_PROJECT_NAME`, default `messenger-clone`), and injects active `[[d1_databases]]` (`DB`) + `[[r2_buckets]]` (`APP_R2`) between `# BEGIN AUTO-PROVISIONED BINDINGS` and `# END AUTO-PROVISIONED BINDINGS` in `wrangler.toml`.
    - **2nd+ Rebuilds:** Detects existing D1 `uuid` and R2 bucket via Cloudflare REST API v4 and reuses them with `0` duplicate creation calls.

### C. Standalone Admin Control Center V2 (`admin/`) & Standalone Page Manager (`manage/`)
- **`admin/` (`messenger-clone-admin`):**
  - `admin/src/{main.tsx,App.tsx,api.ts,types.ts,index.css}` + `admin/src/components/{ErrorBoundary,Sidebar,TopBar,OverviewSection,ConfigSection,LiveDataSection,PreviewSection,SecuritySection}.tsx` + `admin/src/components/ui/*`.
  - Deployed independently to Cloudflare Pages (`npm run cf:deploy:admin` / `admin/wrangler.toml`) or served at `/admin/` in local Vite dev (`npm run dev`) / opt-in Express prod (`ENABLE_ADMIN_STATIC=true`).
- **`manage/` (`page-manager`):**
  - `manage/{index.html,app.js,zip.js,styles.css,wrangler.toml,_headers,package.json,CLOUDFLARE-DEPLOY.md,AGENTS.md,agent-index.json}` + `manage/schema/*` + `manage/docs/*`.
  - Strictly isolated from runtime (`0` imports from `manage/` in `src/`, `server.ts`, or `functions/`); excluded from `dist/`, `.wrangler/functions-dist/`, and Clean `.zip` exports.

---

## 3. Complete Automated Test Suite Inventory (`127 / 127` Passing Across `16` Suites)

| # | Test File | Test Cases | Coverage Area |
| :---: | :--- | :---: | :--- |
| 1 | `src/App.Config.test.ts` | `8` | Global `App.Config` schema resolution, strict patch validation, dynamic manifest page IDs, and `triggerTargetMap` wholesale replacement (`BUG-01`). |
| 2 | `src/components/pageConfig.test.ts` | `4` | Per-page `page.config.tsx` resolution, pure-JSON defaults, and `TopNav` notification label parity. |
| 3 | `src/components/trgpages/windowsLight/windowsLight.test.ts` | `4` | `windowsLight` `globalAsset` background (`bg.png`), favicon/icon/logo resolution, popup/notice models, and `0` viewport overlap. |
| 4 | `src/core/apiClient.test.ts` | `3` | Read-only public client SDK (`fetchAppConfig`, `fetchChats`, `fetchChatMessages`), timeout clamping, and zero public write helpers. |
| 5 | `src/core/db/sqlStateStore.test.ts` | `12` | `db0` multi-DB SQL state store (`sqlite`/`postgresql`/`d1`), cold-restart persistence, `100`-param D1 batch safety, differential pruning, and non-blocking `ping()`. |
| 6 | `src/core/pageManifest.test.ts` | `4` | Strict `validatePageManifest`, prototype-pollution guards, and array config element validation (`AUDIT20-16`). |
| 7 | `src/core/workspaceStore.test.ts` | `7` | Workspace state reducer, filter tabs, `Escape` handling, and mobile `preserveMobileView` selection (`AUDIT20-06`). |
| 8 | `src/data/mockChats.test.ts` | `4` | `CHAT_LIST` (`9` conversations, Ahmed default `#4`), category/search filtering, null-safe `getActiveChat`, and per-chat timelines. |
| 9 | `src/data/profileGenerator.test.ts` | `5` | `10,000` unique USA girls names, deterministic seeded batches, `globalAsset` avatars, and `randomuser.me` parser validation. |
| 10 | `src/globalAsset/globalAsset.test.ts` | `3` | `GLOBAL_ASSET_REGISTRY` integrity across all `entryPages` and `trgpages` (including `windowsLight` `bg.png`, `logo.png`, `icon.svg`, popup SVGs, and `12` girl JPEG portraits). |
| 11 | `src/runner/entryRouting.test.ts` | `3` | Dynamic entry provider routing, popup config mapping, and `ChatsPage` shell decoupling (`BUG-06`). |
| 12 | `src/trgCore/trgRouting.test.ts` | `5` | Dynamic target registry filtering from installed manifests, trigger-to-target resolution, and `TrgPageRenderer` decoupling. |
| 13 | `server.test.ts` | `26` | Express full-stack server, `/api/*` public read-only lock (`403`), `/api/admin/*` fail-closed auth (`401`/`503`), rate limiting (`429`), `ETag`/`304`, streaming `100 KB` cap (`413`), SQLite/Pg persistence, and `ADMIN_FRAME_ANCESTORS` CSP. |
| 14 | `functions/api/cloudflareApi.test.ts` | `19` | Cloudflare Pages Functions (`/api/*` & `/api/admin/*`), `DB + APP_R2` (`cloudflare-d1+r2` dual backup & cold D1 recovery), `DB` (`cloudflare-d1`), `DATABASE_URL` (Neon HTTP), `APP_R2` (`cloudflare-r2` + `409`), `APP_STATE_KV` (`cloudflare-kv` + `409`), `migrations/0001_initial.sql` parity, and idempotent 1st-build create vs. 2nd-build reuse in `scripts/cf-auto-provision.ts`. |
| 15 | `scripts/manageApp.test.ts` | `14` (`1` suite) | Standalone `/manage/` manifest validator, duplicate folder guard, path traversal sanitizer, Clean `.zip` secret exclusions (`.dev.vars`, `.env*`), and standalone Cloudflare Pages badge detection. |
| 16 | `scripts/adminApp.test.ts` | `6` | Standalone Admin V2 (`admin/`) security (in-memory token only, zero `VITE_*` secrets), `ConfigSection` draft stability, `LiveDataSection` concurrency locks, mobile drawer accessibility, and `VITE_API_BASE_URL` pre-fill. |
| **Total** | **`16` Test Files** | **`127` Tests** | **`127 / 127` PASS (`0` failures)** |

---

## 4. Mandatory Continuation Rules from `Baseline 48`
When starting any new feature, update, or bugfix from this point forward:
1. **Reference `Baseline 48` (`notes/BASELINE/48_FULL_FORENSIC_CONTINUATION_BASELINE_FREEZE.md`)** as the locked starting baseline in your pre-update plan inside `notes/`.
2. **Preserve Pure Read-Only Public App & Decoupled Admin V2 / Manage Isolation:** Never add public database mutation controls to `src/`, never expose `API_AUTH_TOKEN` in `VITE_*`, and never import `manage/` from `src/`, `server.ts`, or `functions/`.
3. **Run the Full Verification Gate After Every Code Change:**
   ```bash
   npm run pages:sync && npm run cf:provision && npm test && npm run lint && npm run cf:build:all
   ```
4. **Sync `notes/`, `project/`, and `docs/`** together with their folder `README.md` and `MANIFEST.md` files on every phase completion.
