# `001` — Forensic Audit & Exact Scope Lock (`Baseline 15`)

> **Matched Baseline:** [`notes/BASELINE/15_MANAGE_CLOUDFLARE_VERIFIED_BASELINE_FREEZE.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/notes/BASELINE/15_MANAGE_CLOUDFLARE_VERIFIED_BASELINE_FREEZE.md)
> **Source Audit:** [`notes/012-PRODUCTION-READINESS-FORENSIC-AUDIT-REPORT.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/notes/012-PRODUCTION-READINESS-FORENSIC-AUDIT-REPORT.md)

---

## 1. Verified Production Bug Inventory (`P-01`–`P-04`)

| ID | Severity | File(s) & Lines | Summary | Assigned Phase |
| :--- | :--- | :--- | :--- | :--- |
| **`P-01`** | High | `src/core/apiClient.ts` (L21, L38–57), `src/App.tsx` (L16–34), `src/pages/entry/WorkspacePage/Page.tsx` (L533–570) | `setApiAuthToken()` exists in `apiClient.ts` but is never wired in `App.tsx` / `WorkspacePage`; enabling `API_AUTH_TOKEN` locks out UI writes (`401`) | **Phase 01** |
| **`P-04`** | Low-Medium | `server.ts` (L58–59), `functions/api/[[path]].ts` (L78–81) | `forceSyncOnRead` defaults to `true` on Cloudflare persistent bindings, but stays `undefined` on Node `postgresql`/`neon` unless `FORCE_SYNC_ON_READ=true` | **Phase 01** |
| **`P-02`** | Medium-High | `manage/app.js` (L95–158), `src/core/pageManifest.ts` (L220–286), `scripts/sync-pages.ts` (L25, L60–90) | `manage/app.js` manifest validator & codegen miss `assets.*`, `meta.label`/`description`, `routeIds` regex, duplicate `routeIds`, path parity, and `folderName` sort | **Phase 02** |
| **`P-03`** | Medium | `package.json` (L10–20), `manage/agent-index.json`, `manage/AGENTS.md`, `manage/docs/02,03,05` | `manage/` docs & `agent-index.json` reference `npm run typecheck` and `npm run sync:pages`, while `package.json` defines `lint` and `pages:sync` | **Phase 02** |

---

## 2. Exact Scope Lock Per Phase

### Phase 01 Scope Lock (Production Auth Token UI Wiring & Multi-Worker Node Read Sync)
- **Allowed Files:**
  - `src/App.tsx`
  - `src/pages/entry/WorkspacePage/Page.tsx`
  - `server.ts`
- **Strictly Forbidden Outside Scope:** No changes to `apiEngine.ts`, `apiClient.ts`, `App.Config.ts`, DB adapters, `manage/`, or `DEMO-01`–`DEMO-05`.

### Phase 02 Scope Lock (`/manage/` Validator Parity & `package.json` Script Alignment)
- **Allowed Files:**
  - `manage/app.js`
  - `package.json`
  - `manage/AGENTS.md`
  - `manage/agent-index.json`
  - `manage/docs/02-CREATE-ENTRY-PAGE-GUIDE.md`
  - `manage/docs/03-CREATE-TRG-PAGE-GUIDE.md`
  - `manage/docs/05-AI-AGENT-WORKFLOW-AND-CHECKLIST.md`
- **Strictly Forbidden Outside Scope:** No changes to React runtime pages, `server.ts`, `[[path]].ts`, DB adapters, or `DEMO-01`–`DEMO-05`.
