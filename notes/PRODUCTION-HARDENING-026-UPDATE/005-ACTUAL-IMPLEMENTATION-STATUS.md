# `005` — Actual Implementation Status Tracker (`PRODUCTION-HARDENING-026-UPDATE`)

- **Locked Baseline:** [`Baseline 38`](../BASELINE/38_PRE_PRODUCTION_HARDENING_026_BASELINE_FREEZE.md) (`2026-12-04`)
- **Rule:** Record ONLY features directly verified in live source code and passing tests. Never list planned work as completed until its phase passes the full verification gate.

---

## 1. Actually Working Features Verified (Post-Phase 04 — Track Complete)

| Category | Verified Working Capability | Live Proof |
| :--- | :--- | :--- |
| **Dual-Runtime HTTP Engine & Edge Security** | Express (`server.ts`) & Cloudflare Pages Functions (`functions/api/[[path]].ts`) share `createApiEngine()` (`112/112` tests PASS). Cloudflare persistent bindings fail closed (`503 ADMIN_AUTH_NOT_CONFIGURED`) on `/api/admin/*`; Neon init errors fail closed (`503 STORAGE_INIT_FAILED` with safe CORS); `resolveEffectiveCorsOrigin()` strips wildcard `*` with `API_AUTH_TOKEN`; `/api/admin/health` serializes `ping()` via `withMutationLock`; message delete recalculates `chat.time`; Admin `POST` routes enforce non-object & unknown-key validation. | `src/core/apiEngine.ts`, `functions/api/[[path]].ts`, `server.test.ts`, `functions/api/cloudflareApi.test.ts` |
| **Multi-DB SQL Persistence (`db0`)** | 7 normalized SQL tables (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`, `config_history`) across SQLite, PostgreSQL (`pg`), Neon HTTP, Cloudflare D1, KV, and memory; empty `chat_messages` persists explicit `messagesByChatId: {}`; dialect-safe `ensureWorkspaceTasksDetailsColumn()` eliminates cold-start `ALTER TABLE` error noise. | `src/core/db/schema.ts`, `src/core/db/sqlStateStore.ts`, `src/core/db/sqlStateStore.test.ts` |
| **Pure Read-Only Public App** | `ChatsPage`, `InstagramEntryPage`, `SupportPage`, `WindowsLightPage` render from DB config (`GET /api/config`, `GET /api/chats`, `GET /api/chats/:id/messages`) with `ETag`/`304`, live `site.appName` -> `document.title` sync, clean `ChatsPage` favicon unmount restoration, accurate read-only `SupportPage` copy & manifest metadata, URL query sync (`?view=&entry=&trg=&chat=`), timed popups, and `autoTrgRouting`; public writes blocked (`403 ADMIN_ONLY`); zero orphaned `WorkspacePage` assets or unused `SupportTrgPopup`. | `src/App.tsx`, `src/core/apiClient.ts`, `src/pages/**`, `src/trgCore/trgRouting.ts`, `src/globalAsset/index.ts` |
| **Standalone React 19 Admin V2** | Zero-`src/`-coupling React 19 + Vite 8 + Tailwind v4 app (`admin/`) with deterministic `admin/package-lock.json` (`0` audit vulns), AuthGate, Overview telemetry, structured per-page form cards (`basePath.length < 3`, clean `entryPageIds` without stale `'workspace-control'` filter), invalid-JSON Save blocking, non-wiping `configHistory`, `ConfirmBar` + busy locks on Reset/Rollback/dirty Refresh/message & task Delete, `taskDrafts` sync/cleanup, Live Split Preview with cross-origin framing notice, JSON Inspector export/apply, and light/dark theme. | `admin/package-lock.json`, `admin/src/{api.ts,App.tsx}`, `admin/src/components/*.tsx`, `scripts/adminApp.test.ts` |
| **JSON-Manifest Page Codegen, Dev Parity & `/manage/`** | `npm run pages:sync` validates manifests & emits `pages.{manifest,ui}.gen.ts`; Vite dev `/manage` & `/admin` serve full binary/font/map MIME types; offline `/manage/` browser editor imports/edits/validates/exports `.zip` (without dead `PROTECTED_CORE_PAGE_IDS`) excluding `manage/`, `admin/node_modules/`, and `admin/dist/`; all 11 locked developer & `/manage/` docs synced. | `scripts/sync-pages.ts`, `vite.config.ts`, `manage/{app,zip}.js`, `docs/**`, `manage/docs/**`, `scripts/manageApp.test.ts` |

---

## 2. Features / Fixes Track Status (`PRODUCTION-HARDENING-026-UPDATE`)

| Phase | Items | Current Status |
| :---: | :--- | :---: |
| **Phase 01** | Edge fail-closed `/api/admin/*` on persistent Cloudflare bindings (`AUDIT26-01`), empty `chat_messages` persistence without seeded resurrection (`AUDIT26-02`), fail-closed `503 STORAGE_INIT_FAILED` on Neon init errors (`AUDIT26-03`), disallow wildcard `CORS_ALLOWED_ORIGIN=*` with `API_AUTH_TOKEN` (`AUDIT26-04`). | **Verified & Completed (`2026-12-04`)** |
| **Phase 02** | Locked `persistence.ping()` on `/api/admin/health` (`AUDIT26-10`), `chat.time` update on message delete (`AUDIT26-11`), non-object & unknown-key validation on 3 Admin `POST` routes (`AUDIT26-12`), zero-noise dialect-safe `ensureSchema()` column migration (`AUDIT26-14`). | **Verified & Completed (`2026-12-04`)** |
| **Phase 03** | Apply `site.appName` to `document.title` (`AUDIT26-05`), generate `admin/package-lock.json` (`AUDIT26-06`), cross-origin preview guidance (`AUDIT26-07`), structured per-page form cards & invalid-JSON save guard (`AUDIT26-08`), non-wiping `configHistory` + Refresh/Delete `ConfirmBar` & busy locks (`AUDIT26-09`), exclude `admin/node_modules/` & `admin/dist/` in `/manage/` (`AUDIT26-13`). | **Verified & Completed (`2026-12-04`)** |
| **Phase 04** | Remove orphaned `WorkspacePage` asset registry/folders & unused `SupportTrgPopup` + stale guards (`AUDIT26-15`), expand dev MIME map & restore favicon on unmount (`AUDIT26-16`), sync public `SupportPage` copy & all locked developer/manage doc files (`DOC26-01`–`DOC26-08`). | **Verified & Completed (`2026-12-04`)** |

---

## 3. Intentionally Read-Only / Demo Public Surfaces (Permanent Architecture Boundary)

These **6** surfaces are intentionally static/read-only per `AGENTS.md` Rule #1 and are tracked here for transparency:
- `DEMO26-01`: `TopNav` center tabs (`Video`, `Friends`, `Marketplace`, `Gaming`) toggle visual state only.
- `DEMO26-02`: Public `ChatsPage` & `InstagramEntryPage` have no public message composer, mute toggle, or backend read-receipt mutation.
- `DEMO26-03`: `ChatInfoPanel` `"Customize chat"` displays static theme text; `"Profile"` toggles `'Chat info'`.
- `DEMO26-04`: `SupportPage` is a read-only topic browser without a public ticket submission form.
- `DEMO26-05`: `WindowsLightPage` (`DemoDesk`) uses mockup copy with local-only button feedback.
- `DEMO26-06`: Public `randomizeOnReload` shuffles identities in client memory (`builtin-local`) without mutating DB.
