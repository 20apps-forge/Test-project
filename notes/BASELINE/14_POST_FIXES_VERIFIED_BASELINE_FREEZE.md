# Baseline 14 — Post-Fixes Verified Authoritative Baseline Freeze

> **Status:** **ACTIVE AUTHORITATIVE CONTINUATION BASELINE**
> **Repository:** [`ha4k/Test-project`](https://dev.vib.tools/ha4k/Test-project/src/branch/main) (`main` branch)
> **Verified HEAD Commit:** [`47218bd5e8aa8b3e5dd77a9a3fd888e7d5327605`](https://dev.vib.tools/ha4k/Test-project/commit/47218bd5e8aa8b3e5dd77a9a3fd888e7d5327605)
> **Verified Tree SHA:** `404f8d76a58c4f69f03c0f5070472b5ad0091c5b` (`430` total git tree entries)
> **Supersedes:** `13_POST_PHASE_04_VERIFIED_BASELINE_FREEZE.md`
> **Verification Method:** Direct source-code forensic audit via Gitea MCP (`main` branch). *(Note: Sandbox environment has no local Node/shell execution; run `npm run typecheck` and `npm test` in CI/local Node before production deployment.)*

---

## 1. Completed Update Track Summary (`POST-PHASE-04-PRODUCTION-FIXES`)

All **`3 / 3` Scope-Locked Phases** resolving **`F-01`–`F-09`** are completed and verified on `main`:

| Phase | Commit | Resolved Findings | Verified Source Files |
| :--- | :--- | :--- | :--- |
| **Phase 01** | [`68cbd57b`](https://dev.vib.tools/ha4k/Test-project/commit/68cbd57b5d20cf1763142ab320e45806c84276cc) | `F-01`, `F-02`, `F-03` | `server.ts`, `functions/api/[[path]].ts`, `.env.example`, `wrangler.toml`, `src/runner/entryRouting.tsx`, `src/App.Config.ts` |
| **Phase 02** | [`2f407fb5`](https://dev.vib.tools/ha4k/Test-project/commit/2f407fb5499a19f84bdeda4cf89f84e772f8bdb1) | `F-04`, `F-05`, `F-07` | `src/core/workspaceStore.ts`, `src/App.tsx`, `src/core/db/nodeDbAdapter.ts`, `functions/api/edgeDbAdapter.ts`, `manage/app.js` |
| **Phase 03** | [`47218bd5`](https://dev.vib.tools/ha4k/Test-project/commit/47218bd5e8aa8b3e5dd77a9a3fd888e7d5327605) | `F-06`, `F-08`, `F-09` | `src/components/entryPages/ChatsPage/layout/TopNav.tsx`, `src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx`, `README.md` |

---

## 2. Live Architecture & Module Map (Source-Verified)

| Layer | Authoritative Paths | Verified Responsibilities |
| :--- | :--- | :--- |
| **Node Server** | `server.ts` | Express adapter delegating `/api/*` to `createApiEngine`, parsing `API_AUTH_TOKEN`, `REQUIRE_AUTH_FOR_READS`, `FORCE_SYNC_ON_READ`, `CORS_ALLOWED_ORIGIN`, `RATE_LIMIT_MAX_MUTATING_PER_MIN`, and serving Vite dev / `dist/` |
| **Cloudflare Edge** | `functions/api/[[path]].ts`, `edgeDbAdapter.ts`, `kvStateStore.ts`, `wrangler.toml` | Cloudflare Pages Functions handler supporting D1 (`d1.batch`), Neon HTTP, KV, and memory fallback; defaults `forceSyncOnRead: true` on persistent bindings unless overridden |
| **Shared API Engine** | `src/core/apiEngine.ts`, `src/core/apiClient.ts` | Unified REST API (`/api/health`, `/api/config`, `/api/chats*`, `/api/workspace/tasks*`), Bearer auth, rate limiting, and client `AbortController` timeout (`500..60000` ms) |
| **Database (`db0`)** | `src/core/db/schema.ts`, `sqlStateStore.ts`, `nodeDbAdapter.ts` | 6-table normalized schema (`SQLite`, `pg.Pool`, `neon-http`, `D1`); non-transactional `all`/`get` pool reads isolated from active `txClient` |
| **Config & State** | `src/App.Config.ts`, `src/core/workspaceStore.ts`, `src/App.tsx` | Validated `GlobalAppConfig` (`apiTimeoutMs` `500..60000` ms), reducer-safe `MERGE_CHAT_THREAD` for async chat switching |
| **Page Packages** | `src/pages/{entry,trg}/<Page>/`, `scripts/sync-pages.ts`, `src/generated/` | Self-contained `manifest.json` + `Page.tsx` packages compiled into `pages.manifest.gen.ts` & `pages.ui.gen.ts`; `src/entryPages/` & `src/trgpages/` act as compatibility barrels |
| **Runner & Target** | `src/runner/entryRouting.tsx`, `entryPopup.tsx`, `src/trgCore/` | Strict-typed entry/target routing (`CHATS_ENTRY_PAGE_ID`, `INSTAGRAM_ENTRY_PAGE_ID`) and popup dispatch |
| **Dev Page Manager** | `manage/index.html`, `manage/app.js`, `manage/zip.js`, `manage/styles.css` | Dev-only ZIP/manifest inspector with array-safe config editing and `Enter`/`Escape`/`blur` guards |
| **Chats UI & A11y** | `src/components/entryPages/ChatsPage/` | Dynamic `notificationsCount` ARIA label in `TopNav.tsx` and protocol-validated (`http:`/`https:`) clickable links in `ChatInfoPanel.tsx` |

---

## 3. Real Capabilities vs Demo-Only Controls (`DEMO-01`–`DEMO-05`)

- **Real / Working:** Full-stack API & DB persistence, runtime config `GET`/`PATCH`, chat/thread read/send/mute/read-mark, hybrid USA Girls profile engine (`randomuser.me` + 10,000-name deterministic fallback + 12 local avatars), Workspace Tasks CRUD, `sync-pages.ts` codegen, and `/manage/` ZIP/manifest tool.
- **Demo-Only (Explicitly Labeled `(Demo)`):**
  - `DEMO-01`: Voice/Video call buttons (`ChatArea.tsx`, `InstagramEntryPage/Page.tsx`) — simulated call log messages.
  - `DEMO-02`: Composer media/sticker/GIF/emoji buttons (`ChatComposer.tsx`, `InstagramEntryPage/Page.tsx`) — text placeholders.
  - `DEMO-03`: `TopNav.tsx` center tabs (`Video`, `Friends`, `Marketplace`, `Gaming`) — visual state toggle only.
  - `DEMO-04`: `WindowsLightPage` (`src/pages/trg/windowsLight/Page.tsx`) — static Lorem-Ipsum mockup + real decision logging.
  - `DEMO-05`: `SupportPage` (`src/pages/trg/SupportPage/Page.tsx`, `trgRouting.ts`) — static help cards + real `/api/workspace/tasks` form.

---

## 4. Continuation Rules for Future Updates & AI Agents

1. **Always Start From This File:** Read `14_POST_FIXES_VERIFIED_BASELINE_FREEZE.md` as the single source of truth for the current codebase state.
2. **Page Package Workflow:** Edit pages under `src/pages/{entry,trg}/<Page>/` and re-run `npm run sync:pages` (never edit `src/generated/*.gen.ts` manually).
3. **Config & Validation Parity:** Any change to `App.Config.ts` bounds must stay synchronized with `WorkspacePage/Page.tsx` and `apiClient.ts`.
4. **Before Production Release:** Execute `npm run typecheck`, `npm test`, and `npm run build` in a Node.js environment.
