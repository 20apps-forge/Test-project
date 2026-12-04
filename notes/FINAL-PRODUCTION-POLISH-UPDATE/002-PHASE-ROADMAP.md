# `002` — A–Z Phased Implementation Roadmap (`Baseline 15`)

> **Total Phases:** `2` Scope-Locked Phases (`Phase 01` → `Phase 02`)
> **Goal:** Resolve all `4` remaining verified findings (`P-01`–`P-04`) cleanly without disturbing any existing working feature or UI.

---

## Phase 01: Production Auth Token UI Wiring & Multi-Worker Node Read Sync (`P-01`, `P-04`)
- **Targets:**
  1. **`P-01`:** Hydrate `setApiAuthToken()` in `src/App.tsx` from `sessionStorage` on mount (if present), and add a masked API Auth Token input + Apply/Clear control in `src/pages/entry/WorkspacePage/Page.tsx` (in the Runtime Config card) that updates `setApiAuthToken` and `sessionStorage` cleanly.
  2. **`P-04`:** In `server.ts`, default `forceSyncOnRead` to `true` when `resolvedDb?.driver === 'postgresql' || resolvedDb?.driver === 'neon'` (unless `FORCE_SYNC_ON_READ` is explicitly set to `'false'`), matching Cloudflare Edge's multi-isolate read-sync safety.
- **Untouched Guarantee:** Zero changes to `apiEngine.ts`, `apiClient.ts`, `App.Config.ts`, DB adapters, `manage/`, or `DEMO-01`–`DEMO-05`.

---

## Phase 02: `/manage/` Validator Parity & `package.json` Script Alignment (`P-02`, `P-03`)
- **Targets:**
  1. **`P-02`:** Upgrade `manage/app.js` (`validateManifestObject`, `parseManifestsFromSessionFiles`, `regenerateCodegenFiles`, `installPageEntries`) to enforce `assets.{photos,videos,audio}` string maps, `meta.label`/`meta.description`, `routeIds` slug regex, `group`/`folderName` path parity, duplicate `routeIds` rejection, and `folderName` sorting matching `src/core/pageManifest.ts` & `scripts/sync-pages.ts`.
  2. **`P-03`:** Add `"sync:pages": "npm run pages:sync"` and `"typecheck": "npm run lint"` convenience aliases in `package.json`, and normalize `manage/AGENTS.md`, `manage/agent-index.json`, and `manage/docs/{02,03,05}` to reference the canonical commands (`pages:sync`, `lint`) consistently.
- **Untouched Guarantee:** Zero changes to React UI components, `server.ts`, `[[path]].ts`, or DB adapters.
