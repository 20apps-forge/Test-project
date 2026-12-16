# Baseline 64 — Verified Full-Project Forensic Continuation Baseline Freeze

- **Baseline ID:** **`Baseline 64`** *(Supersedes `Baseline 63` — **Active Authoritative Continuation Baseline**)*
- **Frozen At:** `2026-12-16T06:04:00-08:00`
- **Previous Authoritative Baseline:** `Baseline 63` (`63_USER_PORTAL_ADMIN_CONFIG_SYNC_BASELINE_FREEZE.md`)
- **Completed Since Baseline 63:** `notes/USER-PORTAL-AND-ADMIN-CONFIG-SYNC-UPDATE/` (**`2 / 2` phases**, all **`9 / 9`** findings `SYNC-01`–`SYNC-09` implemented, regression-tested, and live Playwright-verified)
- **Active Pending Update Tracks:** **None (`0` open tracks / `0` open phases)** — Clean, green, production-ready handoff state
- **Runtime & Toolchain (Live-Measured):** `Node.js v22.24.0` (`engines >= 22.12.0`), `npm 10.9.9`, `React ^19.0.1`, `Vite ^8.3.0` (bundled `v8.4.0`), `Tailwind CSS ^4.3.3`, `TypeScript ^7.0.2`, `Express ^4.21.2`, `Wrangler ^4.170.0`, `db0 ^0.4.2`, `pg ^8.23.1`, `@neondatabase/serverless ^1.2.2`, `lucide-react ^0.546.0`

---

## 1. Quick-Start Continuation Brief (For Developers & AI Agents)

Start any future audit, bugfix, or feature from these exact ground-truth facts — **no exploratory guessing required**:

1. **Three Decoupled Surfaces, One Config Contract (`src/App.Config.ts`):**
   - **Public Read-Only User Portal (`src/`, `server.ts`, `functions/`):** 100% read-only and config-driven (`2` Entry Pages + `2` Target Pages = `4` installed page packages, `4` target routes). Legacy public write routes (`PATCH /api/config`, `POST /api/chats/*`, `/api/workspace/tasks*`) return `403 ADMIN_ONLY`.
   - **Standalone Admin Control Center V2 (`admin/`):** Independent React 19 + Vite 8 + Tailwind v4 SPA (`0` imports from root `src/`, `--radius: 0rem`, zero box shadows, Light/Dark theme). Authenticates via runtime Bearer token stored per-tab in `window.sessionStorage` (`admin-v2-session`) and talks exclusively to `/api/admin/*`.
   - **Dev-Only Page Manager (`manage/`):** Standalone vanilla ES/HTML tool strictly excluded from `dist/`, `.wrangler/functions-dist/`, `admin/dist/`, and all runtime imports.
2. **Exact Verified Health State at Freeze:**
   - **Tests:** **`157 / 157` PASS (`0` fail, `0` skipped)** across **`16` test suites**.
   - **TypeScript Typechecks:** **`0` errors** across all 3 projects (`lint:app`, `lint:functions`, `lint:admin`).
   - **Config & Schema Parity:** **`106 / 106` leaf keys** (`105` editable leaves + `1` `schemaVersion`) with **`0` drift** across `GET /api/admin/schema`, `GET /api/admin/config`, and `GET /api/config`.
   - **Build Artifacts:** `npm run cf:build:all` compiles cleanly (`dist/`, `.wrangler/functions-dist/`, `admin/dist/`, `manage/`), with **`0` generated `wrangler.toml`** files left on disk.
3. **Where To Put Next Work:**
   - Before editing source code for any new feature/bugfix, create a Scope-Locked plan folder under `notes/<TRACK-NAME>/` referencing **`Baseline 64`**.
   - After editing code, run the mandatory Verification Gate (`Section 8`) and update `notes/`, `project/`, `docs/` (if contracts changed), and root `MEMORY.md`.

---

## 2. Live-Measured Workspace Inventory (Pre-`64_*` Freeze Creation)

Measured directly on disk excluding build/runtime caches (`node_modules/`, `.git/`, `dist/`, `.wrangler/`, `.aistudio/`, `.playwright-cli/`, `tmp/`, `data/`, `admin/dist/`, `admin/node_modules/`):

| Top-Level Scope | Files | Bytes | Role |
| :--- | ---: | ---: | :--- |
| `(root)` | `18` | `300,765` | `package.json`, `server.ts`, `server.test.ts`, `vite.config.ts`, `wrangler.template.toml`, `MEMORY.md`, `AGENTS.md`, configs |
| `src/` | `127` | `795,451` | Public SPA, `App.Config.ts`, `core/` (API/DB/Store), `pages/{entry,trg}/`, `components/`, `generated/`, `runner/`, `trgCore/`, `globalAsset/`, `data/` |
| `admin/` *(source only)* | `35` | `241,305` | Standalone Admin Control Center V2 (`admin/src/**`, `admin/package.json`, `admin/wrangler.template.toml`, docs) |
| `functions/` | `6` | `125,945` | Cloudflare Pages Functions catch-all (`api/[[path]].ts`), D1/Neon/R2/KV adapters & edge tests |
| `manage/` | `27` | `116,625` | Dev-only browser Page Manager (`app.js`, `zip.js`, `index.html`, `styles.css`, `schema/`, `docs/`) |
| `migrations/` | `1` | `1,976` | Authoritative 7-table SQL schema (`0001_initial.sql`) |
| `scripts/` | `5` | `139,500` | `sync-pages.ts`, `cf-auto-provision.ts`, `cf-d1-init.ts`, `adminApp.test.ts`, `manageApp.test.ts` |
| `public/` | `41` | `4,291,226` | Static public media assets & favicons |
| `docs/` | `49` | `170,469` | Permanent Developer Documentation Suite (API, architecture, configuration, guides, testing) |
| `project/` | `15` | `177,018` | Permanent Internal Engineering Reference & `changelog/phase-and-update-logs.md` |
| `notes/` *(pre-`64_*` freeze)* | `394` | `2,774,976` | Forensic audits (`001`–`036`), Baselines (`00`–`63`), and completed update tracks |
| **Total Clean Workspace** | **`718`** | **`9,135,256`** | **Zero uncompiled drift, zero secret leaks, zero generated `wrangler.toml`** |

### Freshly Compiled Build Artifacts Verified on Disk (`npm run cf:build:all`)

| Artifact Output | Files | Bytes | Forensic Integrity Checks |
| :--- | ---: | ---: | :--- |
| `dist/` *(Public SPA)* | `33` | `1,056,252` | `0` `/manage/` files or leaks; includes bundled `win.mp3`, `logo.webp`, `bg.png`, CSS, JS chunks |
| `.wrangler/functions-dist/` *(Pages Worker)* | `1` | `441,487` | `index.js`: **`0`** `node:` imports, **`0`** `react` imports, **`0`** `/manage/` references |
| `admin/dist/` *(Admin V2 SPA)* | `7` | `566,802` | **`0`** imports from root `src/`, **`0`** `VITE_*` secret/token leaks |
| `manage/` *(Static Pages Output)* | `27` | `116,625` | `npm run cf:build:manage` PASS; **`0`** runtime imports from `src/`, `server.ts`, `functions/`, `admin/src/` |
| Generated `wrangler.toml` Files on Disk | `0` | `0` | Clean — `/wrangler.toml`, `/admin/wrangler.toml`, `/manage/wrangler.toml` remain gitignored & absent |

---

## 3. Cryptographic Drift Anchors (37 Core Files — SHA-256 First 16 Hex)

Use this table to verify zero unauthorized drift before starting the next update:

| File Path | Size (Bytes) | SHA-256 (16-Hex) | Layer / Responsibility |
| :--- | ---: | :--- | :--- |
| `package.json` | `2,854` | `5d1a39dbd91ba0f1` | Root scripts, deps, `pretest` auto-build |
| `server.ts` | `12,492` | `686721b4f4a15d45` | Express 4 adapter, Vite dev middleware, prod static |
| `vite.config.ts` | `11,483` | `59b1d2c6484bbbda` | Vite 8 config, `/admin/` & `/manage/` dev middleware |
| `wrangler.template.toml` | `1,609` | `ebdc1ceb36be395d` | Cloudflare Pages root template |
| `migrations/0001_initial.sql` | `1,976` | `d5e26d277240c6f6` | Authoritative 7-table SQL schema |
| `src/App.tsx` | `21,989` | `acb0129577595fc4` | Root SPA orchestrator, URL sync, routing & popups |
| `src/App.Config.ts` | `47,144` | `c8df26c3b87b57c2` | Single source of truth config, validator & merger |
| `src/core/apiEngine.ts` | `70,608` | `3e11a5b51b34d667` | Shared Web Standard API engine (`/api/*` & `/api/admin/*`) |
| `src/core/db/sqlStateStore.ts` | `36,281` | `ed0634f22bb9b070` | `db0` SQL persistence store (D1-safe single-line init) |
| `src/core/db/nodeDbAdapter.ts` | `15,898` | `f7f4579d420093ad` | Node SQLite / Postgres / Neon / Memory selector |
| `src/generated/pages.manifest.gen.ts` | `21,990` | `c2e6c1cb192dbc9b` | Generated manifest registry (`npm run pages:sync`) |
| `src/generated/pages.ui.gen.ts` | `663` | `f1186f64ee253364` | Generated page UI component map (`npm run pages:sync`) |
| `src/runner/entryRouting.tsx` | `6,112` | `5055554627c9db1a` | `EntryPageRenderer`, auto-routing & popup guards |
| `src/runner/entryPopup.tsx` | `8,306` | `b77e1cb21451ce11` | Global Entry Redirect Runner popup |
| `src/trgCore/trgRouting.ts` | `8,089` | `898ff355652d1e15` | Target registry builder & trigger-to-target resolver |
| `src/trgCore/TrgPageRenderer.tsx` | `2,769` | `8fc2d57b4331f054` | Target Page wrapper forwarding `popupConfig` |
| `src/pages/entry/ChatsPage/Page.tsx` | `9,196` | `42ed12cf0a88f85b` | `facebook-messenger` Entry Page |
| `src/pages/entry/InstagramEntryPage/Page.tsx` | `15,810` | `350088371e9301af` | `instagram-direct` Entry Page |
| `src/components/entryPages/ChatsPage/layout/TopNav.tsx` | `5,441` | `13687ff642e93d5e` | `ChatsPage` TopNav (interpolated `notificationsLabel`) |
| `src/pages/trg/SupportPage/Page.tsx` | `3,542` | `069ad19a80128dd4` | `support-center` Target Page (`3` routes) |
| `src/pages/trg/windowsLight/Page.tsx` | `14,709` | `d36e8ecf653a5637` | `windows-light-page` Target Page (`bgMusic` + sequential `Esc`) |
| `src/pages/trg/windowsLight/page.manifest.json` | `3,032` | `5b1be5432fbdd6a2` | `windowsLight` manifest (incl. `bottomBarNotice.enabled`) |
| `src/components/trgpages/windowsLight/page.config.tsx` | `5,811` | `44a992b9b367d4ec` | `windowsLight` pure-JSON config defaults & merger |
| `functions/api/[[path]].ts` | `12,331` | `e0b369167fd22b56` | Cloudflare Pages Functions catch-all & 6-tier storage |
| `functions/api/edgeDbAdapter.ts` | `10,008` | `d8b10112c3be54ea` | Edge D1 whitespace-normalizing & Neon HTTP adapter |
| `admin/package.json` | `819` | `870c92d7d987acb6` | Standalone `messenger-clone-admin` v2.0.0 manifest |
| `admin/src/App.tsx` | `40,318` | `2b558a2d2a11a02a` | Admin V2 root state, diff-patch, `If-Match`, session restore |
| `admin/src/api.ts` | `11,529` | `d9cfe5ed863ccbd7` | Admin V2 HTTP SDK + `sessionStorage` token manager |
| `admin/src/types.ts` | `2,480` | `884f778463383d01` | Admin V2 TypeScript contracts (`routeIds`, `configRevision`) |
| `admin/src/components/Sidebar.tsx` | `21,283` | `1bdfb32b5f33d48b` | Collapsible domain dropdown sidebar + search auto-expand |
| `admin/src/components/ConfigSection.tsx` | `22,260` | `ca1079b5a7079b3e` | Scoped Global/Messaging/Page forms + live `defaultChatId` select |
| `admin/src/components/LiveDataSection.tsx` | `35,337` | `20330eda930c54bb` | Chats/Messages/Profiles/Tasks CRUD + `randomizeOnReload` banner |
| `admin/src/components/LivePreviewPane.tsx` | `9,683` | `56e5f23b87dc351a` | Page-aware `1440px`/`390px` live preview + route switcher |
| `admin/src/components/JsonInspectorSection.tsx` | `7,339` | `a4229aa18bb1d65e` | Raw JSON editor omitting dead legacy popup keys + paste warning |
| `manage/app.js` | `43,408` | `3a76f1ab34eff7a8` | Dev-only Page Manager client logic |
| `scripts/sync-pages.ts` | `5,808` | `27d156faa19e1ece` | Page manifest codegen CLI (`npm run pages:sync`) |
| `scripts/cf-auto-provision.ts` | `33,785` | `e1f904be53d443c9` | Idempotent build-time Cloudflare D1/R2 provisioner |

---

## 4. Installed Pages, Routes & Exact `106 / 106` Config Leaf Matrix

Verified live against `GET /api/admin/schema`, `GET /api/admin/config`, and `GET /api/config` (**`0` schema drift**):

### Installed Page Packages (`npm run pages:sync` -> `2 entry + 2 trg`)

| Page Kind | Folder | Page ID (`pageId`) | Active Route IDs | Query URL Example | Leaf Keys |
| :--- | :--- | :--- | :--- | :--- | ---: |
| Entry | `src/pages/entry/ChatsPage/` | `facebook-messenger` | `facebook-messenger` | `/` or `/?entry=facebook-messenger` | `24` |
| Entry | `src/pages/entry/InstagramEntryPage/` | `instagram-direct` | `instagram-direct` | `/?entry=instagram-direct` | `18` |
| Target | `src/pages/trg/SupportPage/` | `support-center` | `support-help`, `support-privacy`, `support-account` | `/?view=support&trg=support-help` | `3` |
| Target | `src/pages/trg/windowsLight/` | `windows-light-page` | `windows-light` | `/?view=support&trg=windows-light` | `31` |

### Global Config Sections (`30` Leaf Keys)

| Section | Leaf Keys | Exact Keys |
| :--- | ---: | :--- |
| `schemaVersion` | `1` | `schemaVersion` (read-only metadata; stripped in `JsonInspectorSection` display) |
| `site` | `2` | `site.appName`, `site.defaultChatId` *(live-chat validated `400` on invalid ID + `<Select>` in Admin)* |
| `routing` | `10` | `defaultView`, `activeEntryPageId`, `activeTrgPageId`, `triggerTargetMap.{privacy-support,account-help,instagram-support,manual}`, `allowUrlOverride`, `autoTrgRouting`, `autoTrgRoutingDelayMs` |
| `popup` | `13` | `enabled` *(master gate)*, `continueLabel`, `cancelLabel`, `showTargetSelector`, `lockPopup`, `closeOnBackdropClick`, `backdropBlur`, `showCloseIcon`, `showIgnoreButton`, `allowEscapeClose`, `showOncePerSession` + `2` legacy compatibility keys (`autoShowOnEntry`, `autoShowDelayMs` — hidden in `JsonInspectorSection` baseline view with inline paste warning) |
| `profiles` | `4` | `defaultMode`, `defaultScope`, `randomizeOnReload`, `apiTimeoutMs` |
| **Grand Total** | **`106`** | **`30` Global + `76` Per-Page = `106 / 106` (`0` drift across Schema / Admin / Public)** |

---

## 5. Persistence Topology & Live-Verified API Surface

### Storage Priority Tiers
- **Cloudflare Pages Functions (`functions/api/[[path]].ts`):** `1. cloudflare-d1+r2` (`DB` + `APP_R2`) -> `2. cloudflare-d1` (`DB`) -> `3. neon-postgres` (`DATABASE_URL`) -> `4. cloudflare-r2` (`APP_R2`) -> `5. cloudflare-kv` (`APP_STATE_KV`) -> `6. memory`
- **Node.js Express (`server.ts` + `nodeDbAdapter.ts`):** `DB_DRIVER=auto` selects `SQLITE_PATH` (`node:sqlite`) -> `DATABASE_URL` (`pg` or `@neondatabase/serverless`) -> `memory`
- **SQL Tables (`migrations/0001_initial.sql` — `7` Tables):** `app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`, `config_history`

### Live HTTP Probe Proof (`http://localhost:3000` at Freeze Time)

| Endpoint / Probe | Live Result | Verified Contract |
| :--- | :---: | :--- |
| `GET /api/health` | **HTTP `200`** | `{"ok":true,...}` |
| `GET /api/admin/health` | **HTTP `200`** | `{"ok":true,"runtime":"express-node","storageMode":"memory","storageHealthy":true,...}` |
| `GET /api/config` | **HTTP `200`** | `ETag` present, `Cache-Control: public, max-age=0, must-revalidate`, `106` config leaves |
| `GET /api/admin/config` | **HTTP `200`** | `ETag` present, `Cache-Control: private, no-store`, `106` config leaves, `9` chats, `9` threads, `configRevision` |
| `GET /api/admin/schema` | **HTTP `200`** | `defaultGlobalConfig` + `defaultPagesConfig` = `106` leaves (`0` drift), `4` manifests (`2` entry, `2` trg, `4` trg routes) |
| `GET /api/chats` | **HTTP `200`** | `9` baseline chats |
| `PATCH /api/config` *(legacy public write)* | **HTTP `403`** | `code: "ADMIN_ONLY"` |
| `POST /api/workspace/tasks` *(legacy public write)* | **HTTP `403`** | `code: "ADMIN_ONLY"` |
| `GET /admin/` & `GET /` | **HTTP `200`** | Valid SPA HTML (`<div id="root">`) |
| `GET /admin/assets/does-not-exist.js` | **HTTP `404`** | No SPA HTML fallback on missing asset files |

### Complete Admin V2 Endpoint Map (`/api/admin/*`)
- **Auth & Concurrency:** Fail-closed via `Authorization: Bearer <API_AUTH_TOKEN>` (unless `ALLOW_UNAUTHENTICATED_ADMIN="true"` in dev); optimistic concurrency via optional `If-Match` -> `409 CONFIG_REVISION_CONFLICT`.
- **Routes:** `HEAD|GET /api/admin/health`, `GET /api/admin/schema`, `GET|PATCH /api/admin/config`, `GET /api/admin/config/history`, `POST /api/admin/config/rollback`, `POST /api/admin/config/reset`, `POST /api/admin/chats/profiles`, `GET /api/admin/chats/:id/messages`, `PATCH /api/admin/chats/:id`, `PATCH /api/admin/chats/:id/{read,mute}`, `POST /api/admin/chats/:id/messages`, `DELETE /api/admin/chats/:id/messages/:messageId`, `GET|POST /api/admin/tasks`, `PATCH|DELETE /api/admin/tasks/:id`.

---

## 6. Automated Test & Verification Gate Proof (`157 / 157` PASS)

Executed live at freeze time (`npm run pages:sync && npm test && npm run lint && npm run cf:build:all`):

| Check | Result | Exact Metrics |
| :--- | :---: | :--- |
| `npm run pages:sync` | **PASS** | Generated registries for `2 entry + 2 trg` pages |
| `npm test` (`tsx --test`) | **PASS (`157 / 157`)** | `16` test files, `0` fail, `0` skipped, `10,775.60 ms` |
| `npm run lint:app` (`tsc --noEmit`) | **PASS** | `0` TypeScript errors |
| `npm run lint:functions` (`tsc -p functions/tsconfig.json --noEmit`) | **PASS** | `0` TypeScript errors |
| `npm run lint:admin` (`npm --prefix admin run typecheck`) | **PASS** | `0` TypeScript errors |
| `npm run cf:build` | **PASS** | `dist/` (`782 ms`, `33` files) + `.wrangler/functions-dist/index.js` (`441,487 B`) |
| `npm run cf:build:admin` | **PASS** | `admin/dist/` (`509 ms`, `7` files, `566,802 B`) |
| `npm run cf:build:manage` | **PASS** | Static Cloudflare Pages output ready |

### Active Test Suite Inventory (`16` Files)
1. `src/App.Config.test.ts`
2. `src/components/pageConfig.test.ts`
3. `src/components/trgpages/windowsLight/windowsLight.test.ts`
4. `src/core/apiClient.test.ts`
5. `src/core/db/sqlStateStore.test.ts`
6. `src/core/pageManifest.test.ts`
7. `src/core/workspaceStore.test.ts`
8. `src/data/mockChats.test.ts`
9. `src/data/profileGenerator.test.ts`
10. `src/globalAsset/globalAsset.test.ts`
11. `src/runner/entryRouting.test.ts`
12. `src/trgCore/trgRouting.test.ts`
13. `server.test.ts`
14. `functions/api/cloudflareApi.test.ts`
15. `scripts/manageApp.test.ts`
16. `scripts/adminApp.test.ts`

---

## 7. Known Intentional Boundaries (Do Not Mistake For Bugs)

Documented from Forensic Audits `034`–`036` so future updates do not accidentally break intended architecture:
1. **`SupportPage` Static Route Metadata (`SYNC-10`):** `BUILTIN_TRG_ROUTE_METADATA` (`support-help`, `support-privacy`, `support-account`) topic/article copy is intentionally static in `src/trgCore/trgRouting.ts`; only `header.sectionPrefix` & `overview.topicsHeading` are Admin-editable.
2. **Admin-Only Workspace Tasks (`SYNC-10`):** `workspace_tasks` CRUD is strictly Admin-only (`/api/admin/tasks*`); public User Portal displays zero task UI and `/api/workspace/tasks*` always returns `403 ADMIN_ONLY`.
3. **Read-Only Decorative Entry Controls (`SYNC-10`):** Call/video/emoji/attach/reaction icons on `ChatsPage` and `InstagramEntryPage` are intentionally read-only UI chrome with zero public DB mutations.
4. **Legacy Compatibility Keys (`SYNC-07`):** `popup.autoShowOnEntry` and `popup.autoShowDelayMs` remain accepted by backend schema for backwards-compatible payloads, are stripped from `JsonInspectorSection` baseline display (with inline warning if manually pasted), while active per-page timing is controlled via `pages.<entryPageId>.entryPopup.{enabled, autoShowOnEntry, autoShowDelayMs}`.
5. **Cloudflare Pre-Build Hygiene:** Root `/wrangler.toml`, `/admin/wrangler.toml`, and `/manage/wrangler.toml` are intentionally gitignored so Cloudflare Dashboard secrets/bindings are preserved across deploys.

---

## 8. Non-Negotiable Rules For Continuing From Baseline 64

1. **Scope Lock First:** Before modifying source code for any new update or bugfix, document the exact Scope Lock inside `notes/<NEW-TRACK>/` referencing **`Baseline 64`**.
2. **Preserve Architectural Isolation:**
   - Never add DB mutations or workspace controls to Public User Portal (`src/pages/**`, `src/components/**`).
   - Never import root `src/` or bundle `API_AUTH_TOKEN` into `admin/src/`.
   - Never import `manage/` into `src/`, `server.ts`, `functions/`, or `admin/src/`.
   - Never manually edit `src/generated/pages.*.gen.ts` — always run `npm run pages:sync`.
3. **Mandatory Verification Gate After Every Code Change:**
   ```bash
   npm run pages:sync && npm test && npm run lint && npm run cf:build:all
   ```
4. **Real-Time Documentation Sync (`AGENTS.md`):** Update the active track's `003`/`004`/`005`, `project/changelog/phase-and-update-logs.md`, `docs/` (if contracts/APIs changed), and root `MEMORY.md` immediately upon completing any phase.
