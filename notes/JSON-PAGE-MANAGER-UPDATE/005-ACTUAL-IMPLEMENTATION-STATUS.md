# 005 — Actual Implementation Status (`JSON-PAGE-MANAGER-UPDATE`)

**Last Verified:** `2026-12-04` (Matched to `Baseline 10`, Commit `fd17d7338b6d804e8c0ff02bce260733ef8e81bd`)

---

## 1. Verified Working Capabilities (`Baseline 10` — Active Now)
- **Dual-Runtime Core:** Express (`server.ts`) and Cloudflare Pages Functions (`functions/api/[[path]].ts`) sharing `src/core/apiEngine.ts`.
- **Multi-DB Persistence:** `db0` SQL layer (`node:sqlite`, `pg.Pool`, stateless HTTP `neon()`, Cloudflare `D1Database` `batch()`) + `APP_STATE_KV` + `memory` fallback across 6 normalized tables (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`).
- **5-Page Entry/Target System:** `ChatsPage` (`facebook-messenger`), `InstagramEntryPage` (`instagram-direct`), `WorkspacePage` (`workspace-control`), `SupportPage` (`support-center`), and `windowsLight` (`windows-light-page`) with `EntryPopup`, `autoTrgRouting`, and URL history sync (`?view=&entry=&trg=&chat=`).
- **Security & Testing:** Optional `API_AUTH_TOKEN`, sliding-window rate limiter, CORS, `65 / 65` passing tests across `13` suites, `0` lint errors, and clean `npm run cf:build`.

---

## 2. Pending Deliverables (`Phase 01` – `Phase 06` — Not Yet Implemented)

| Feature / Deliverable | Target Phase | Current State |
| :--- | :---: | :--- |
| Generic `PageManifestJson` schema & shape-based validator (`src/core/pageManifest.ts`) | Phase 01 | **Completed** (`src/core/pageManifest.ts` + `src/core/pageManifest.test.ts`) |
| Self-contained `src/pages/{entry,trg}/<Page>/` packages with `page.manifest.json` | Phase 02 | **Completed** (All 5 pages packaged with exact config parity) |
| Zero-edit codegen script (`scripts/sync-pages.ts` -> `src/generated/pages.*.gen.ts`) | Phase 02 | **Completed** (`pages:sync` + `pre*` hooks + `vite.config.ts` asset copy) |
| Dynamic routing/renderer/DB fallback & generic contract tests | Phase 03 | **Completed** (`App.Config.ts`, `entryRouting.tsx`, `trgRouting.ts`, `TrgPageRenderer.tsx`, `sqlStateStore.ts`, `pageConfig.test.ts`) |
| Dev-only `/manage/` route isolation in `server.ts` & `vite.config.ts` | Phase 04 | **Completed** (`server.ts`, `vite.config.ts`, `server.test.ts`) |
| Browser-based `/manage/` Page Manager UI + clean `.zip` exporter | Phase 05 | **Completed** (`manage/{index.html,styles.css,zip.js,app.js}`) |
| `manage/` deletion safety check, docs sync & `Baseline 11` freeze | Phase 06 | **Completed** (`README.md`, `AGENTS.md`, `Baseline 11` frozen) |
