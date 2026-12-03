# 006 — Exact Code Patch Spec & Proof Reference (`Phase 01` -> `Phase 04`)

**Anchored Baseline:** [`../BASELINE/05_CLOUDFLARE_DEV_DOCS_BASELINE_FREEZE.md`](../BASELINE/05_CLOUDFLARE_DEV_DOCS_BASELINE_FREEZE.md)  
**Purpose:** Single line-level code blueprint so `Phase 01–04` can be implemented sequentially with zero guesswork and zero regression to existing features.

---

## 1. Phase 01 Code Patch Spec — Core API Engine & Cloudflare Worker Persistence

### A. Current Code Proof (Problem Lines)
- `functions/api/[[path]].ts` (lines `6–20`):
  ```ts
  export interface CloudflarePagesEnv {
    [key: string]: unknown;
  }
  // ...
  return async (context) => {
    return engine.handleRequest(context.request as unknown as Request);
  };
  ```
- `src/core/apiEngine.ts` (lines `40–49`, `163–206`, `494`):
  - No `persistence` adapter option on `CreateApiEngineOptions`.
  - No `OPTIONS` preflight handler or `HEAD /api/health`.
  - `GET /api/health` returns `{ ok, service, runtime, timestamp }` without `storageMode`.

### B. Exact Phase 01 Patch Targets
1. **`src/core/apiEngine.ts`:**
   - Export snapshot types & optional persistence hook interface:
     ```ts
     export interface ApiEngineStateSnapshot {
       appConfig: GlobalAppConfig;
       chats: ChatItem[];
       profileConfig: ProfileConfig;
       tasks: WorkspaceTask[];
       messagesByChatId: Record<number, ServerThreadItem[]>;
     }

     export interface ApiStatePersistence {
       load: () => Promise<Partial<ApiEngineStateSnapshot> | null>;
       save: (snapshot: ApiEngineStateSnapshot) => Promise<void>;
     }
     ```
   - Extend `CreateApiEngineOptions`:
     ```ts
     export interface CreateApiEngineOptions {
       fetchRandomUsers?: (count: number) => Promise<unknown>;
       randomUserTimeoutMs?: number;
       initialAppConfig?: PartialGlobalAppConfig;
       runtimeLabel?: string;
       storageLabel?: 'memory' | 'cloudflare-kv' | 'custom';
       persistence?: ApiStatePersistence;
       onPersistAsync?: (promise: Promise<void>) => void;
     }
     ```
   - Hydrate once safely inside `handleRequest` if `options.persistence` is provided (`try { ... } catch` fallback to initial defaults) and persist after successful mutating routes (`PATCH /api/config`, `POST /api/chats/profiles`, `POST /api/chats/:id/messages`, `PATCH /api/chats/:id/read`, `PATCH /api/chats/:id/mute`, `POST /api/workspace/tasks`, `PATCH /api/workspace/tasks/:id`).
   - Add `OPTIONS` preflight (`204` with `Allow: GET, POST, PATCH, HEAD, OPTIONS`) and `HEAD /api/health` (`200` empty body), and add `storageMode: options.storageLabel ?? (options.persistence ? 'custom' : 'memory')` to `GET /api/health`.
   - Zero changes to existing response shapes or status codes (`server.test.ts` remains 100% compatible).
2. **`functions/api/kvStateStore.ts` *(New File)*:**
   - Wraps Cloudflare `KVNamespace` key `'messenger-clone:api-state:v1'` with strict `load()` JSON object check and safe error handling so corrupt/unavailable KV never fails API responses.
3. **`functions/api/[[path]].ts`:**
   - Update `CloudflarePagesEnv`:
     ```ts
     export interface CloudflarePagesEnv {
       APP_STATE_KV?: KVNamespace;
       [key: string]: unknown;
     }
     ```
   - Normalize incoming Worker request cleanly into a Web Standard `Request` (`new Request(context.request.url, ...)` for non-GET/HEAD bodies or clean adapter) without `as unknown as Request`.
   - When `context.env.APP_STATE_KV` is bound, attach `createKvStateStore(context.env.APP_STATE_KV)` + `onPersistAsync: (p) => context.waitUntil(p)`; otherwise use pure zero-config in-memory engine cleanly.
4. **`functions/api/cloudflareApi.test.ts` & `server.test.ts`:**
   - Verify mock `KVNamespace` hydration across two separate `createPagesApiHandler` isolates, unbound fallback (`storageMode: 'memory'`), `OPTIONS` (`204`), and `HEAD /api/health` (`200`).

---

## 2. Phase 02 Code Patch Spec — CI Lockfile & `wrangler.toml`

1. **`package-lock.json` *(Generated via `npm install --package-lock-only`)*:**
   - Locks exact installed dependency graph for Cloudflare `npm ci` / `npm run build` environments without altering `package.json` runtime dependencies or `bun.lock`.
2. **`wrangler.toml` (lines `1–4`):**
   - Preserve lines `1–3` verbatim and add commented template for optional production KV binding:
     ```toml
     name = "messenger-clone"
     compatibility_date = "2026-11-29"
     pages_build_output_dir = "dist"

     # Optional persistent edge state (create via: npx wrangler kv namespace create APP_STATE_KV)
     # [[kv_namespaces]]
     # binding = "APP_STATE_KV"
     # id = "<your-kv-namespace-id>"
     ```
3. **`public/_routes.json` & `public/_headers`:** Keep untouched (already verified compliant).

---

## 3. Phase 03 Code Patch Spec — `WorkspacePage` Runtime & `App.Config` Control Card

### A. Current Code Proof (Unwired Lines)
- `src/core/apiClient.ts` lines `71–76`: `updateAppConfig` exported, never imported.
- `src/App.tsx` lines `158–162`: `Promise.all([fetchChats(), fetchWorkspaceTasks(), fetchAppConfig()])` omits health probe.
- `src/entryPages/WorkspacePage.tsx` lines `130–202`: switches entry/target IDs only in local reducer state without saving via `PATCH /api/config`, and lacks `autoTrgRouting` / `autoTrgRoutingDelayMs` / `popup.enabled` UI.

### B. Exact Phase 03 Patch Targets (Zero Modal — Strictly Inside `WorkspacePage.tsx`)
1. **`src/core/apiClient.ts`:**
   - Add:
     ```ts
     export interface ApiHealthInfo {
       ok: boolean;
       service: string;
       runtime: string;
       storageMode?: string;
       timestamp: string;
     }

     export function fetchApiHealth() {
       return requestJson<ApiHealthInfo>('/api/health');
     }
     ```
2. **`src/App.tsx`:**
   - Fetch `fetchApiHealth()` cleanly during initial hydration (`setRuntimeHealth` state) with graceful null fallback when offline.
   - Add `handleUpdateAppConfig(patch: PartialGlobalAppConfig)`: calls `updateAppConfig(patch)`, updates `appConfig` state cleanly (keeping `hasAutoRoutedRef` in sync when toggling `autoTrgRouting`), and surfaces inline status/error message cleanly without crashes.
   - Persist `activeEntryPageId` / `activeTrgPageId` changes (or expose `"Save as Server Default"` / auto-sync inside Workspace Control) without breaking instant local switching.
3. **`src/entryPages/WorkspacePage.tsx`:**
   - Add one compact `<Card variant="surface">` section inside `WorkspacePage` titled **`Runtime & App.Config Control`**:
     - Live runtime badge (`runtimeHealth?.runtime` -> e.g. `cloudflare-pages-functions` or `express-node`, plus `storageMode`: `cloudflare-kv` / `memory`, or `Offline / Local`).
     - `autoTrgRouting` checkbox/toggle + `autoTrgRoutingDelayMs` numeric input (`0..120000`).
     - `popup.enabled` & `popup.autoShowOnEntry` toggles + `popup.autoShowDelayMs` input (`0..120000`).
     - Compact **"Save Runtime Config"** button (invokes `onUpdateAppConfig(...)`, disables while saving, renders crisp inline `role="status"` / `role="alert"` message).
   - Strict isolation: Uses only `Card` from `../components/entryPages/WorkspacePage/ui` and `lucide-react` icons (`Server`, `Sliders`, `Check`, etc.). **No modal dialog created.**

---

## 4. Phase 04 Documentation & Governance Sync Targets

| Target File | Exact Out-of-Sync Facts To Fix |
| :--- | :--- |
| `README.md` | Replace `19 tests` -> `41+`, Express-only framing -> Express + Cloudflare Pages & Functions, fix test command, add `windowsLight`, `App.Config.ts`, `apiEngine.ts`, and change `docs/` label to Developer Docs. |
| `AGENTS.md` | Align `docs/` description with Developer Documentation Suite, mention `src/core/apiEngine.ts` + `functions/api/[[path]].ts`, update test command to `npm test`. |
| `project/architecture/server-and-api.md` | Document `src/core/apiEngine.ts`, `functions/api/[[path]].ts`, `kvStateStore.ts`, `/api/config`, `OPTIONS`/`HEAD`, and `fetchApiHealth`/`updateAppConfig`. |
| `project/architecture/folder-structure-and-setup.md` | Fix `.env.example` (`PORT=3000`), remove deleted `docs/{workflows,settings}/`, add `functions/`, `wrangler.toml`, `public/{_routes.json,_headers}`, `.nvmrc`, `App.Config.ts`, `windowsLight.tsx`. |
| `project/architecture/state-and-routing.md` & `project/modules/entry-runner-and-target.md` | Fix `ACTIVE_TRG_PAGE_ID = 'windows-light'`, document `TrgPageRenderer`, `windowsLight`, `autoTrgRouting`, and Workspace Runtime Config controls. |
| `project/modules/data-and-testing.md` & `ui-layout-and-sections.md` | Update `29` -> `41+` passing tests across `11+` files; document per-page `entryPopup.tsx`, `trgPopup.tsx`, and `windowsLight/*` components. |
| `notes/{README,003,004,005}.md` & `project/changelog/phase-and-update-logs.md` | Update completion logs after every phase and point `notes/README.md` to `BASELINE/05_*`. |
