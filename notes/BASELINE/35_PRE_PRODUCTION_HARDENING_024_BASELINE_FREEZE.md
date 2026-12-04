# Baseline 35 — Pre-`PRODUCTION-HARDENING-024-UPDATE` Freeze (`2026-12-04`)

- **Baseline ID:** `Baseline 35`
- **Base Commit:** `7949e786ab3ffeb6d01b7d09ce8bf1151ba27b82` (`main`, `20apps-forge/Test-project`)
- **Supersedes:** `Baseline 34` (`notes/BASELINE/34_FULL_FORENSIC_VERIFIED_BASELINE_FREEZE.md`, commit `c631be0`)
- **Matched Forensic Audit:** [`notes/024-FULL-PRODUCTION-FORENSIC-AUDIT-REPORT.md`](../024-FULL-PRODUCTION-FORENSIC-AUDIT-REPORT.md)
- **Active Update Track:** [`notes/PRODUCTION-HARDENING-024-UPDATE/`](../PRODUCTION-HARDENING-024-UPDATE/001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md) (`0 / 4` Phases completed)

---

## 1. Frozen Repository State Summary (Verified from Live Source)

| Layer | Verified Active State at `Baseline 35` |
| :--- | :--- |
| **Public App (`src/`)** | Pure read-only SPA (`ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`). `WorkspacePage` removed; zero admin CTAs or write mutations in `src/core/{apiClient,workspaceStore}.ts`. |
| **API Engine (`src/core/apiEngine.ts`)** | `1,532` lines. Shared across Node (`server.ts`) and Cloudflare Pages Functions (`functions/api/[[path]].ts`). Enforces `403 ADMIN_ONLY` on public writes, `API_AUTH_TOKEN` constant-time auth, `100 KB` payload limit, `ETag`/`304` on `/api/config`, and 10-entry `configHistory`. |
| **SQL Persistence (`src/core/db/`)** | `6` tables in `schema.ts` (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`). Supports `node:sqlite`, `pg`, `@neondatabase/serverless`, and Cloudflare `D1`. **Gap (`AUDIT-01`):** `config_history` table is missing. |
| **KV & Memory Persistence** | `functions/api/kvStateStore.ts` stores full `ApiEngineStateSnapshot` JSON (including `configHistory`); zero-config `memory` fallback works in-process. |
| **Admin Control Center V2 (`admin/`)** | Standalone React 19 + Vite 8 + Tailwind CSS v4 + Cloudflare Pages SPA (`admin/package.json`, `admin/wrangler.toml`, `admin/public/_headers`). **Gaps (`AUDIT-02`, `AUDIT-03`, `AUDIT-04`):** Missing `/api/admin/chats/profiles` UI, missing task/chat optional fields, stale `jsonDraft` textarea on reset/rollback. |
| **Build, Lint & Tests (`package.json`)** | `npm run lint` (`tsc --noEmit && tsc -p functions/tsconfig.json --noEmit`) and `npm test` (`tsx --test ...`). **Gap (`AUDIT-07`):** Does not run `cd admin && npm run typecheck && npm run build`. |
| **Docs & Hygiene** | **Gaps (`AUDIT-05`, `AUDIT-06`, `AUDIT-08`):** Unused `ChatComposer.tsx`, empty `WorkspacePage` asset dirs, demo-only `TopNav` tabs & `windowsLight` feedback, and stale counts/changelogs in `docs/`, `notes/003`, `notes/005`, `project/changelog/`. |

---

## 2. Freeze Lock Declaration

No production code edits have started under `PRODUCTION-HARDENING-024-UPDATE`. All `8` verified findings (`AUDIT-01`–`AUDIT-08`) are locked to `Phase 01`–`Phase 04` in `notes/PRODUCTION-HARDENING-024-UPDATE/001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md`.
