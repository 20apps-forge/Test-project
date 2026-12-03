# 005 — Actual Implementation Status Tracker (`Baseline 07 -> Option-01 db0 Plan`)

Tracks **currently verified working features (`Baseline 07`)** separately from **planned `Phase 01–04` `db0` multi-database updates**.

---

## A. Currently Verified Working Features (`Baseline 07`)

| Feature / Subsystem | Verified Live Behavior | Code Proof |
| :--- | :--- | :--- |
| Entry Pages (`ChatsPage`, `InstagramEntryPage`, `WorkspacePage`) | 3-column Messenger workspace (`TopNav` isolated to `ChatsPage`), Instagram Direct inbox/thread, non-modal Task & Workspace Control | `src/entryPages/*.tsx`, `src/runner/entryRouting.tsx` |
| Target Pages (`SupportPage`, `windowsLight`) | Support Center (`support-help`, `support-privacy`, `support-account`) + ticket API logging; `DemoDesk` `windowsLight` fixed full-viewport BG + 2 `trgPopups` + 2 `noticeModels` | `src/trgpages/*.tsx`, `src/trgCore/*` |
| Per-Page Configs (`page.config.tsx`) & Optional UI Wiring | All 5 pure-JSON `page.config.tsx` files linked under `GLOBAL_APP_CONFIG.pages`, validated by `validateAppConfigPatch()`, and consumed via optional props with 1:1 fallbacks | `src/components/**/page.config.tsx`, `src/App.Config.ts`, `src/App.tsx` |
| Dual Backend Parity (Memory + Cloudflare KV) | Shared `apiEngine.ts`, Express `server.ts` (`memory`), `functions/api/[[path]].ts` + `kvStateStore.ts` (`APP_STATE_KV` or `memory`), `OPTIONS`/`HEAD /api/health` | `src/core/apiEngine.ts`, `server.ts`, `functions/api/*` |
| Hybrid USA Girls Profile Engine & `globalAsset/` Media | Instant boot + `randomuser.me` (`3000ms` timeout + built-in fallback), `12` avatars, `logo.webp`, `/bg.<ext>` override | `src/data/profileGenerator.ts`, `src/globalAsset/index.ts` |
| Build, Lint, Tests & Governance Docs | `58/58` tests (`13` suites), `0`-error dual `tsc`, `npm run cf:build` clean (`481ms`, `22` `dist/` files, Worker `0` `node:`/`react`), `bun audit` `0` vuln (`308` pkgs), governed doc dirs (`0` broken links) | `package.json`, `package-lock.json`, `bun.lock`, `docs/`, `project/`, `notes/` |
| Shared `db0` Multi-DB SQL Core & Storage Telemetry (`Phase 01`) | `db0` (`^0.4.2`), `pg`, `@neondatabase/serverless` installed; `src/core/db/schema.ts` (6 normalized tables) + `createSqlStateStore()` (`App.Config.pages`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`) verified via `node:sqlite` cold-restart tests (`3/3`) with `0` `node:` imports; `ApiStorageMode` & `formatRuntimeDisplay()` updated | `src/core/db/*`, `src/core/{apiEngine,apiClient}.ts`, `package.json` |
| Node / VPS / cPanel Multi-DB Auto-Connector (`Phase 02`) | `src/core/db/nodeDbAdapter.ts` (`node:sqlite`, `pg`, `neon`, `memory`, SSL & env validation) wired into `server.ts` (`createApiApp` + `startServer` close cleanup); `.env.example` updated; full `createApiApp` SQLite cold-restart persistence & adapter tests (`server.test.ts` `11/11`) passing | `src/core/db/nodeDbAdapter.ts`, `server.ts`, `.env.example`, `server.test.ts` |
| Cloudflare Pages Functions Edge Connector (`Phase 03`) | `functions/api/edgeDbAdapter.ts` (`createD1Persistence`, `createNeonPersistence`, `0` `node:` imports) wired into `functions/api/[[path]].ts` (`DB -> DATABASE_URL -> APP_STATE_KV -> memory` precedence); commented `[[d1_databases]]` template in `wrangler.toml`; `cloudflareApi.test.ts` (`+3`) + live `wrangler pages dev` D1 restart verified | `functions/api/edgeDbAdapter.ts`, `functions/api/[[path]].ts`, `wrangler.toml`, `functions/api/cloudflareApi.test.ts` |
| Telemetry Verification, Dual-Runtime E2E & Full Docs Sync (`Phase 04`) | `formatRuntimeDisplay()` verified across all 6 storage states (`workspaceStore.test.ts` `8/8`); live Chromium Playwright E2E passed on Express SQLite cross-restart (`PATCH /api/config` + task save, `overflowX: 0`, `0` console errors) and Wrangler `--d1 DB=messenger-db`; root, `docs/**`, `project/**`, and `notes/**` synchronized | `src/core/workspaceStore.test.ts`, `README.md`, `AGENTS.md`, `docs/`, `project/`, `notes/` |

---

## B. Planned Updates Still Remaining (`DATABASE-UPDATE` `4 / 4` Complete)

- *None — All `Phase 01–04` updates in the `DATABASE-UPDATE` (`Option-01 db0`) track are complete and verified.*
