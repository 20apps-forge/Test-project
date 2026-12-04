# Baseline 13 — Post-Phase 04 Verified Baseline Freeze

- **Repository:** [`ha4k/Test-project`](https://dev.vib.tools/ha4k/Test-project/src/branch/main) (`main` branch)
- **Previous Active Baseline:** `notes/BASELINE/12_PRODUCTION_BUGFIX_VERIFIED_BASELINE_FREEZE.md`
- **Matched Forensic Audit:** [`notes/011-POST-PHASE-04-FORENSIC-AUDIT-REPORT.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/notes/011-POST-PHASE-04-FORENSIC-AUDIT-REPORT.md)
- **Active Update Track:** [`notes/POST-PHASE-04-PRODUCTION-FIXES/`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/notes/POST-PHASE-04-PRODUCTION-FIXES) (`Phase 01–03`, currently `0/3` completed)

---

## Frozen Baseline State Snapshot

1. **Dual Runtime API:**
   - Express (`server.ts`, `217` lines) + Cloudflare Pages Functions (`functions/api/[[path]].ts`, `170` lines) sharing `createApiEngine` (`src/core/apiEngine.ts`, `1009` lines).
2. **Database & State Persistence (`db0` + Edge KV):**
   - `src/core/db/schema.ts`, `src/core/db/sqlStateStore.ts`, `src/core/db/nodeDbAdapter.ts` (`node:sqlite`, `pg`, `@neondatabase/serverless`), `functions/api/edgeDbAdapter.ts` (D1 `d1.batch`, Neon HTTP), `functions/api/kvStateStore.ts`.
3. **Self-Contained Page Packages & Dev Manager:**
   - `src/pages/{entry,trg}/<Page>/` with `scripts/sync-pages.ts` generating `src/generated/pages.manifest.gen.ts` & `src/generated/pages.ui.gen.ts`.
   - Dev-only `/manage/` UI (`manage/index.html`, `manage/app.js`, `manage/zip.js`).
4. **Demo-Only (`DEMO-01`–`DEMO-05`) Labeling:**
   - All `5` simulated/static controls carry explicit `(Demo)` labels/tooltips.
5. **Verified Open Findings Matched Against `011-POST-PHASE-04-FORENSIC-AUDIT-REPORT.md`:**
   - **`F-01` (Critical):** `REQUIRE_AUTH_FOR_READS` & `FORCE_SYNC_ON_READ` unwired in `server.ts`, `functions/api/[[path]].ts`, `.env.example`, `wrangler.toml`.
   - **`F-02` (Critical):** Missing `INSTAGRAM_ENTRY_PAGE_ID` import in `src/runner/entryRouting.tsx`.
   - **`F-03` (High):** `apiTimeoutMs` upper-bound mismatch (`60000` ms in `WorkspacePage/Page.tsx` & `apiClient.ts` vs `15000` ms in `src/App.Config.ts`).
   - **`F-04` (Medium-High):** Stale closure `state.threadsByChatId` overwrite in `handleSelectChat` (`src/App.tsx`).
   - **`F-05` (Medium-High):** Array config corruption & blur/Enter duplicate firing in `manage/app.js`.
   - **`F-06` (Medium):** Static `notificationsLabel` ARIA mismatch in `TopNav.tsx`.
   - **`F-07` (Medium):** Connector-scoped transaction state risk on concurrent reads in `nodeDbAdapter.ts` & `edgeDbAdapter.ts`.
   - **`F-08` (Low-Medium):** Non-interactive shared links (`<span>`) in `ChatInfoPanel.tsx`.
   - **`F-09` (Low):** `README.md` architecture table drift (`src/pages/` & `manage/` omitted).
