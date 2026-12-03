# 001 — Production Forensic Audit Report (Baseline 05 Matched)

**Audit Timestamp:** `2026-12-03T06:31:00-08:00`  
**Anchored Baseline:** [`../BASELINE/05_CLOUDFLARE_DEV_DOCS_BASELINE_FREEZE.md`](../BASELINE/05_CLOUDFLARE_DEV_DOCS_BASELINE_FREEZE.md)  
**Source Code Edits During Audit:** `0` (verified live on disk + live CLI checks: `npm run lint` `0` errors, `npm test` `41/41`, `npm run cf:build` `668 ms` / `61,623 B` Worker)

---

## 1. Audited Findings & Verified Bug / Mismatch Proofs (Exact Path, Lines & Code Proof)

### Finding CF-01 — Cloudflare Worker Isolate Memory Volatility & Ignored `context.env`
- **Severity:** High (Production Data Persistence Gap on Edge)
- **Exact Code Proof:**
  1. `functions/api/[[path]].ts` (lines `6–20`):
     ```ts
     export interface CloudflarePagesEnv {
       [key: string]: unknown;
     }

     export function createPagesApiHandler(
       options: CreateApiEngineOptions = {}
     ): PagesFunction<CloudflarePagesEnv> {
       const engine = createApiEngine({
         runtimeLabel: 'cloudflare-pages-functions',
         ...options,
       });

       return async (context) => {
         return engine.handleRequest(context.request as unknown as Request);
       };
     }
     ```
  2. `wrangler.toml` (lines `1–4`): contains only `name`, `compatibility_date`, `pages_build_output_dir` — **no** `[[kv_namespaces]]` or `[[d1_databases]]` declaration.
  3. `src/core/apiEngine.ts` (lines `163–190`): stores `appConfig`, `chats`, `profileConfig`, `tasks`, and `messagesByChatId` only in JS closure memory.
- **Impact:** On Cloudflare Edge, `PATCH /api/config`, `POST /api/chats/:id/messages`, `POST /api/chats/profiles`, and `POST/PATCH /api/workspace/tasks` mutate only the warm Worker isolate and reset whenever Cloudflare recycles isolates or serves from another PoP.
- **Scope-Locked Target Phase:** `Phase 01` (optional KV persistence with zero-regression in-memory fallback when unbound).

### Finding CF-02 — Lockfile & CI Script Mismatch (`bun.lock` Present, `package-lock.json` Absent)
- **Severity:** Medium-High (Cloudflare Pages CI Build Risk)
- **Exact File & Config Proof:**
  1. Workspace root lockfile check (`ls -la package-lock.json yarn.lock pnpm-lock.yaml bun.lock`): `bun.lock` (`72,096 B`) is present; **`package-lock.json` does NOT exist**.
  2. `package.json` (lines `17, 21`): `"lint": "npm run lint:app && npm run lint:functions"`, `"cf:deploy": "npm run build && wrangler pages deploy dist"`.
  3. `notes/006-CLOUDFLARE-PAGES-SETUP.md` (line `39`): sets Cloudflare Pages build command to `npm run build`.
- **Impact:** If a CI runner uses `npm ci` alongside `npm run build`, it fails due to missing `package-lock.json`; conversely Bun auto-detection relies solely on `bun.lock`. Generating a synchronized `package-lock.json` guarantees deterministic builds under **both** `npm ci` and `bun install`.
- **Scope-Locked Target Phase:** `Phase 02`.

### Finding CF-03 — Unused Client SDK Exports & Missing Runtime / `App.Config` Controls Inside `WorkspacePage.tsx`
- **Severity:** Medium (Live Config & Edge Telemetry Unwired in UI)
- **Exact Code Proof:**
  1. `src/core/apiClient.ts` (line `71`): `export function updateAppConfig(patch: PartialGlobalAppConfig)` (`0` callers in `src/`).
  2. `src/core/apiClient.ts` (line `100`): `export function fetchChatMessages(chatId: number)` (`0` callers in `src/`).
  3. `src/App.tsx` (lines `158–162`): fetches `fetchChats()`, `fetchWorkspaceTasks()`, `fetchAppConfig()` on boot, **never** queries `GET /api/health`.
  4. `src/App.tsx` (lines `500–505`): `onSelectEntryPage` & `onSelectTrgPage` only dispatch local `SET_ENTRY_PAGE` / `SET_TRG_PAGE` (`workspaceStore.ts:144-153`), discarding changes on reload.
  5. `src/entryPages/WorkspacePage.tsx` (lines `130–202`): exposes no UI to inspect active runtime (`cloudflare-pages-functions` vs `express-node`) or toggle/save `autoTrgRouting`, `autoTrgRoutingDelayMs`, `popup.enabled`, `popup.autoShowOnEntry`, `popup.autoShowDelayMs`.
- **Rule Compliance:** All added controls MUST live strictly inside `WorkspacePage.tsx` — **no Settings modal** (`/AGENTS.md` Rule 2.1).
- **Scope-Locked Target Phase:** `Phase 03`.

### Finding CF-04 — Missing `OPTIONS` Preflight / `HEAD /api/health`, Missing `storageMode` Telemetry & `as unknown` Cast
- **Severity:** Low-Medium (HTTP Compliance & Type Safety)
- **Exact Code Proof:**
  1. `src/core/apiEngine.ts` (lines `199–206, 494`): handles only `GET /api/health`; `OPTIONS /api/*` and `HEAD /api/health` fall through to line `494` returning `404 API route not found` (`NOT_FOUND`).
  2. `functions/api/[[path]].ts` (line `19`): casts `context.request as unknown as Request` instead of constructing a normalized Web Standard `Request` wrapper or cleanly bridged adapter.
- **Scope-Locked Target Phase:** `Phase 01`.

### Finding CF-05 — Unused / Legacy-Styled Helper Popups (`Non-Blocking`)
- **Exact Code Proof:**
  - `src/components/entryPages/InstagramEntryPage/entryPopup.tsx` (`InstagramEntryPopup`), `src/components/entryPages/WorkspacePage/entryPopup.tsx` (`WorkspaceEntryPopup`), and `src/components/trgpages/SupportPage/trgPopup.tsx` (`SupportTrgPopup`) have `0` page callers (`grep` verified). Left untouched unless requested to preserve 100% existing UI parity.

### Finding CF-06 — Stale Governance & Engineering Documentation (`README.md`, `AGENTS.md`, `project/*`, `notes/README.md`)
- **Severity:** Medium (High AI-Agent / Developer Confusion Risk)
- **Exact Code & Line Proof:**
  1. `README.md` (lines `6, 20, 49, 58, 87`): states `Express-only`, **`19` tests** (actual: **`41` tests across `11` files**), hardcoded 6-file test command, omits `functions/`, `apiEngine.ts`, `App.Config.ts`, `windowsLight.tsx`, USA Girls Profile Engine, and mislabels `docs/` as `"User & Operator Manual"`.
  2. `AGENTS.md` (lines `25–30, 41–42`): still describes `docs/` as `"End-User & Operator Guidelines"`, routes as `"in server.ts"`, and omits `functions/**/*.test.ts` from the test gate command.
  3. `project/architecture/server-and-api.md` (lines `1–38`): documents only legacy `server.ts`; omits `apiEngine.ts`, `/api/config`, `functions/api/[[path]].ts`, `wrangler.toml`, and `updateAppConfig`.
  4. `project/architecture/folder-structure-and-setup.md` (lines `15–17, 40–46`): falsely lists `.env.example` vars as `GEMINI_API_KEY, APP_URL` (actual `.env.example:1-3` has `PORT=3000`), cites deleted `docs/{workflows,settings}/`, omits `functions/`, `wrangler.toml`, `_routes.json`, `_headers`, `App.Config.ts`, `windowsLight.tsx`.
  5. `project/architecture/state-and-routing.md` (lines `16, 52`) & `project/modules/entry-runner-and-target.md` (lines `26–28`): claim default `ACTIVE_TRG_PAGE_ID = 'support-help'` (actual `App.Config.ts:119` is `'windows-light'`).
  6. `project/modules/data-and-testing.md` (lines `30–45`): claims **`29` tests** across `7` files (actual: **`41` tests across `11` files**).
  7. `project/modules/ui-layout-and-sections.md` (lines `39–44`): omits `entryPopup.tsx`, `trgPopup.tsx`, and `windowsLight/*`.
- **Scope-Locked Target Phase:** `Phase 04`.

---

## 2. Master Per-Phase Scope Lock Matrix

| Phase | Exact Allowed Files (Modify / Create) | Strictly Forbidden / Untouched |
| :--- | :--- | :--- |
| **Phase 01** | `src/core/apiEngine.ts`, `functions/api/kvStateStore.ts` (new), `functions/api/[[path]].ts`, `functions/api/cloudflareApi.test.ts`, `server.test.ts` | All React UI (`src/App.tsx`, `src/entryPages/*`, `src/trgpages/*`, `src/components/*`), `src/App.Config.ts`, `server.ts` port/Vite setup, `vite.config.ts` |
| **Phase 02** | `package-lock.json` (new via `npm install --package-lock-only`), `wrangler.toml`, `.env.example` (optional KV comment only if needed) | `package.json` dependencies (no unneeded adds), `public/_routes.json`, `public/_headers`, `vite.config.ts`, `public/404.html` (MUST NOT exist) |
| **Phase 03** | `src/core/apiClient.ts`, `src/App.tsx`, `src/entryPages/WorkspacePage.tsx`, `src/core/workspaceStore.test.ts` | `ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`, `ChatsEntryPopup`, `TopNav`, `profileGenerator.ts`, `mockChats.ts`; **ZERO Settings modals** |
| **Phase 04** | `README.md`, `AGENTS.md`, `project/**`, `notes/{README,003,004,005}*.md`, `notes/CLOUDFLARE-PRODUCTION-UPDATE/{003,004,005}.md` | Any unverified claim or `src/`/`functions/` refactor outside Phase 01–03 |
