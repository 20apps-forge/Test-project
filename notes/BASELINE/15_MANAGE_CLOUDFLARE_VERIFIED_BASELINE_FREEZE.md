# Baseline 15 — Post-Fixes + Standalone `manage/` Cloudflare Baseline Freeze

> **Status:** **ACTIVE AUTHORITATIVE CONTINUATION BASELINE**
> **Repository:** [`ha4k/Test-project`](https://dev.vib.tools/ha4k/Test-project/src/branch/main) (`main` branch)
> **Verified HEAD Commit:** [`6af0bc38e558e672003657edb248946e7ee07212`](https://dev.vib.tools/ha4k/Test-project/commit/6af0bc38e558e672003657edb248946e7ee07212)
> **Verified Tree SHA:** `3dc157be352aa27479eebf69ff9d229dc28fb801` (`455` total git tree entries)
> **Supersedes:** `14_POST_FIXES_VERIFIED_BASELINE_FREEZE.md`
> **Verification Method:** Direct source-code forensic audit via Gitea MCP (`main` branch). *(Note: Sandbox environment has no local Node/shell execution; run `npm run typecheck`, `npm test`, and `npm run build` in CI/local Node before production deployment.)*

---

## 1. Completed Milestones Included in This Baseline

1. **`POST-PHASE-04-PRODUCTION-FIXES` (`3 / 3` Phases, `F-01`–`F-09` Resolved):**
   - **Phase 01 ([`68cbd57b`](https://dev.vib.tools/ha4k/Test-project/commit/68cbd57b5d20cf1763142ab320e45806c84276cc)):** Wired `REQUIRE_AUTH_FOR_READS` & `FORCE_SYNC_ON_READ` (`server.ts`, `functions/api/[[path]].ts`, `.env.example`, `wrangler.toml`), fixed missing `INSTAGRAM_ENTRY_PAGE_ID` import (`src/runner/entryRouting.tsx`), and aligned `profiles.apiTimeoutMs` (`500..60000` ms) in `src/App.Config.ts`.
   - **Phase 02 ([`2f407fb5`](https://dev.vib.tools/ha4k/Test-project/commit/2f407fb5499a19f84bdeda4cf89f84e772f8bdb1)):** Added reducer-safe `MERGE_CHAT_THREAD` (`src/core/workspaceStore.ts`, `src/App.tsx`), isolated non-transactional `all`/`get` DB reads (`src/core/db/nodeDbAdapter.ts`, `functions/api/edgeDbAdapter.ts`), and hardened `manage/app.js` array config editing + `Enter`/`Escape`/`blur` guards.
   - **Phase 03 ([`47218bd5`](https://dev.vib.tools/ha4k/Test-project/commit/47218bd5e8aa8b3e5dd77a9a3fd888e7d5327605)):** Dynamic `notificationsCount` ARIA label in `TopNav.tsx`, protocol-validated (`http:`/`https:`) clickable links in `ChatInfoPanel.tsx`, and `README.md` architecture table parity.
2. **`manage/` Developer Docs, Frozen Schemas & AI Agent Index ([`05b06092`](https://dev.vib.tools/ha4k/Test-project/commit/05b060928a49a810008b9885848ac2c50caceec2), [`521b8a13`](https://dev.vib.tools/ha4k/Test-project/commit/521b8a13321f1c0ca2ee942ce7a31fb3d08c9e7a)):**
   - Added `manage/AGENTS.md`, `manage/agent-index.json`, `manage/MANIFEST.md`, `manage/schema/` (`page.manifest.schema.json`, `zip-package.schema.json`, `entry-page.props.schema.md`, `trg-page.props.schema.md`, `MANIFEST.md`), and `manage/docs/` (`01`–`06` A–Z guides + `MANIFEST.md`).
3. **`manage/` Standalone Cloudflare Pages Readiness ([`6af0bc38`](https://dev.vib.tools/ha4k/Test-project/commit/6af0bc38e558e672003657edb248946e7ee07212)):**
   - Added `manage/wrangler.toml` (`pages_build_output_dir = "."`), `manage/_headers`, `manage/package.json`, `manage/CLOUDFLARE-DEPLOY.md`, and standalone safe preview iframe handling in `manage/index.html` & `manage/app.js` (no recursive self-embedding when hosted at `/`).

---

## 2. Live Architecture & Module Map (Source-Verified)

| Layer | Authoritative Paths | Verified Responsibilities |
| :--- | :--- | :--- |
| **Node Server** | `server.ts` | Express `/api/*` via `createApiEngine`, `REQUIRE_AUTH_FOR_READS` & `FORCE_SYNC_ON_READ`, Vite dev / `dist/` |
| **Cloudflare Edge** | `functions/api/[[path]].ts`, `edgeDbAdapter.ts`, `kvStateStore.ts`, `wrangler.toml` | Cloudflare Pages Functions (D1 `d1.batch`, Neon HTTP, KV, memory); defaults `forceSyncOnRead: true` on persistent bindings |
| **Shared API** | `src/core/apiEngine.ts`, `src/core/apiClient.ts` | `/api/health`, `/api/config`, `/api/chats*`, `/api/workspace/tasks*`, Bearer auth, rate limits, `500..60000` ms client timeout |
| **Database (`db0`)** | `src/core/db/schema.ts`, `sqlStateStore.ts`, `nodeDbAdapter.ts` | 6-table normalized schema (`SQLite`, `pg.Pool`, `neon-http`, `D1`); non-transactional reads isolated from `txClient` |
| **Config & State** | `src/App.Config.ts`, `src/core/workspaceStore.ts`, `src/App.tsx` | Validated `GlobalAppConfig`, reducer-safe `MERGE_CHAT_THREAD` |
| **Page Packages** | `src/pages/{entry,trg}/<Page>/`, `scripts/sync-pages.ts`, `src/generated/` | Self-contained `page.manifest.json` + `Page.tsx` (`export default` required); synced to `pages.manifest.gen.ts` & `pages.ui.gen.ts` |
| **Runner & Target** | `src/runner/entryRouting.tsx`, `entryPopup.tsx`, `src/trgCore/` | Entry & target routing (`CHATS_ENTRY_PAGE_ID`, `INSTAGRAM_ENTRY_PAGE_ID`, `TRG_PAGE_REGISTRY`) |
| **Standalone `manage/`** | `manage/` (`index.html`, `app.js`, `zip.js`, `wrangler.toml`, `_headers`, `package.json`, `schema/`, `docs/`, `agent-index.json`) | Standalone Cloudflare Pages deployable static UI, frozen `schemaVersion: 1` schemas, and A–Z AI/dev guides |

---

## 3. Real Capabilities vs Demo-Only Controls (`DEMO-01`–`DEMO-05`)

- **Real / Working:** Full-stack API & DB persistence, runtime config `GET`/`PATCH`, chat/thread read/send/mute/read-mark, hybrid USA Girls profile engine, Workspace Tasks CRUD, `sync-pages.ts` codegen, and standalone Cloudflare-ready `/manage/` tool.
- **Demo-Only (Explicitly Labeled `(Demo)`):** `DEMO-01` (call buttons), `DEMO-02` (composer media/sticker/GIF/emoji), `DEMO-03` (`TopNav` center tabs), `DEMO-04` (`WindowsLightPage` Lorem-Ipsum mockup), `DEMO-05` (`SupportPage` static help cards).

---

## 4. Continuation Rules for Developers & AI Agents

1. **Always Start Here:** Treat `15_MANAGE_CLOUDFLARE_VERIFIED_BASELINE_FREEZE.md` as the single source of truth for the live repository state.
2. **Creating/Editing Pages:** Read `manage/agent-index.json` and `manage/AGENTS.md` first, follow `manage/schema/page.manifest.schema.json`, include `export default` in `Page.tsx`, and run `npm run sync:pages`.
3. **Deploying `manage/`:** Deploy directly via `Build output directory: manage`, or copy `manage/` contents into a standalone repo (`manage/CLOUDFLARE-DEPLOY.md`).
4. **Pre-Release Checks:** Always run `npm run sync:pages && npm run typecheck && npm test && npm run build` in Node.js before production deployment.
