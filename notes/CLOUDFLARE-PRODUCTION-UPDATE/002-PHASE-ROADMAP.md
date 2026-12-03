# 002 — Step-by-Step Phase Roadmap (Scope-Locked Production Cloudflare Update)

**Anchored Baseline:** [`../BASELINE/05_CLOUDFLARE_DEV_DOCS_BASELINE_FREEZE.md`](../BASELINE/05_CLOUDFLARE_DEV_DOCS_BASELINE_FREEZE.md)  
**Forensic Audit Source:** [`001-FORENSIC-AUDIT-REPORT.md`](./001-FORENSIC-AUDIT-REPORT.md)  
**Core Preservation Rule:** Zero existing UI, routing, popup, USA Girls profile, `windowsLight`, or Express (`0.0.0.0:3000`) behavior may regress. All UI controls stay strictly inside `src/entryPages/WorkspacePage.tsx` (NO Settings modal).

---

## Phase Overview (`4` Compact Risk-Free Phases)

| Phase | Title | Findings Closed | Risk Level | Next? |
| :-: | :--- | :--- | :---: | :---: |
| **Phase 01** | Core API Engine & Cloudflare Edge Adapter Hardening | `CF-01`, `CF-04` | Low (additive hooks; memory default intact) | **Yes (Next)** |
| **Phase 02** | CI Lockfile Parity (`package-lock.json`) & `wrangler.toml` Finalization | `CF-02` | Very Low (build/manifest metadata only) | After Phase 01 |
| **Phase 03** | `WorkspacePage` Runtime Health & `App.Config` Control Card (No Modal) | `CF-03` | Low (scoped to `apiClient`, `App`, `WorkspacePage`) | After Phase 02 |
| **Phase 04** | Governance/Docs Full Sync & Live Cloudflare + Express End-to-End Gate | `CF-06` + Full E2E | Very Low (docs sync + verification) | After Phase 03 |

---

## Detailed Phase Execution Plan

### Phase 01 — Core API Engine & Cloudflare Edge Adapter Hardening
1. **Goal:** Give Cloudflare Pages Functions optional persistent KV storage when bound (`APP_STATE_KV`), clean `OPTIONS` / `HEAD /api/health` handling, `storageMode` (`'memory' | 'cloudflare-kv'`) in health payload, and clean request construction without fragile double casts — while `server.ts` and unbound previews continue running `100%` identically in-memory.
2. **Exact Files in Scope:**
   - `src/core/apiEngine.ts` (`CreateApiEngineOptions.persistence`, `OPTIONS` + `HEAD /api/health`, `storageMode` in `/api/health`)
   - `functions/api/kvStateStore.ts` *(new module: serialized JSON snapshot read/write via `KVNamespace` with safe try/catch fallback)*
   - `functions/api/[[path]].ts` *(typed `APP_STATE_KV?: KVNamespace` on `CloudflarePagesEnv`, per-binding engine bootstrap, `ctx.waitUntil` persistence flush)*
   - `functions/api/cloudflareApi.test.ts` & `server.test.ts`
3. **Mandatory Phase 01 Verification Gate:** `npm run lint && npm test && npm run cf:build` + update `003`, `004`, `005` logs.

### Phase 02 — CI Lockfile Parity & `wrangler.toml` Finalization
1. **Goal:** Ensure Cloudflare Pages automated builds succeed identically whether configured with `npm ci` + `npm run build` or `bun install --frozen-lockfile` + `bun run build`.
2. **Exact Files in Scope:**
   - Generate `package-lock.json` cleanly without altering installed dependencies or `package.json` specs (`npm install --package-lock-only`).
   - Update `wrangler.toml` with optional commented `[[kv_namespaces]]` binding guide while keeping default `name`, `compatibility_date`, `pages_build_output_dir = "dist"` clean.
3. **Mandatory Phase 02 Verification Gate:** `bun install --frozen-lockfile --dry-run`, `npm ci --dry-run` (or lockfile consistency verify), `npm run cf:build` + update `003`, `005` logs.

### Phase 03 — Workspace Runtime Status & Persistent `App.Config` Controls (No Modal)
1. **Goal:** Wire unused `updateAppConfig` (`src/core/apiClient.ts:71`) + new `fetchApiHealth()` into `App.tsx` and `WorkspacePage.tsx` so developers/operators see active backend runtime (`Cloudflare Pages Functions` vs `Express Node.js` + `memory` vs `cloudflare-kv`) and can toggle & persist `autoTrgRouting`, `autoTrgRoutingDelayMs`, `popup.enabled`, `popup.autoShowOnEntry`, `popup.autoShowDelayMs`, and `activeEntryPageId`/`activeTrgPageId` directly inside **Task & Workspace Control**.
2. **Exact Files in Scope:**
   - `src/core/apiClient.ts` (add `ApiHealthPayload` & `fetchApiHealth()`)
   - `src/App.tsx` (load health alongside boot hydration; pass `appConfig`, `runtimeHealth`, `onUpdateAppConfig` to `WorkspacePage`)
   - `src/entryPages/WorkspacePage.tsx` (compact **Runtime & Routing Config** card using existing `WorkspacePage/ui` `Card` + Lucide icons — zero modals, zero cross-page imports)
   - `src/core/workspaceStore.test.ts` (or unit check if pure helper extracted)
3. **Mandatory Phase 03 Verification Gate:** `npm run lint && npm test && npm run cf:build` + live browser verification via Playwright against `wrangler pages dev dist` AND Express (`0.0.0.0:3000`) confirming `0` layout overflow, `0` console errors, persisted `/api/config` reload behavior, and untouched `ChatsPage`/`windowsLight`.

### Phase 04 — Documentation Sync & Final Production Sign-Off Gate
1. **Goal:** Reconcile every stale reference across `README.md`, `AGENTS.md`, `project/**`, and root `notes/*.md` with exact live file paths, test counts, and Cloudflare workflows, then execute full sign-off verification.
2. **Exact Files in Scope:**
   - `README.md`, `AGENTS.md`
   - `project/architecture/{folder-structure-and-setup,server-and-api,state-and-routing}.md`
   - `project/modules/{data-and-testing,entry-runner-and-target,ui-layout-and-sections}.md`
   - `project/changelog/phase-and-update-logs.md`
   - `notes/{README,003-PHASE-COMPLETION-LOG,004-ERROR-HANDLING,005-ACTUAL-IMPLEMENTATION-STATUS}.md`, `notes/MANIFEST.md`
3. **Final Sign-Off Gate:**
   - `npm run lint` (`0` errors)
   - `npm test` (`100%` pass)
   - `npm run cf:build` (`0` warnings, `0` `node:` Worker imports)
   - Live `wrangler pages dev dist` + `NODE_ENV=production npm start` probes + folder `README.md`/`MANIFEST.md` check (`100%`).
