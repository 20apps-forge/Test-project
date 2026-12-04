# 006 — Exact Code Patch Specification (`PRODUCTION-HARDENING-019-UPDATE`)

- **Locked Baseline:** Baseline 23 (`notes/BASELINE/23_PRE_PROD_HARDENING_BASELINE_FREEZE.md`)
- **Rule:** Every patch below maps 1:1 to a live source-verified finding in [`notes/019-FULL-PROJECT-PRODUCTION-FORENSIC-AUDIT-REPORT.md`](../019-FULL-PROJECT-PRODUCTION-FORENSIC-AUDIT-REPORT.md). Exact file paths, line numbers, and BEFORE -> AFTER design are locked per phase.

---

## PHASE 01 PATCHES — Backend Data Integrity & Multi-DB Correctness

### Patch 1.1 (`PROD-02`) — `src/core/apiEngine.ts` (L833–913)
- **BEFORE (verified bug):** Mutates `task.title`, `task.status`, `task.priority`, `task.details` directly in-place before validating later fields; returns `400` without restoring `prevSnapshot`; silently ignores unknown keys.
- **AFTER (exact patch plan):**
  1. Define `ALLOWED_TASK_PATCH_KEYS = new Set(['title', 'status', 'priority', 'details'])`.
  2. When `Object.keys(body).length > 0`, first loop `Object.keys(body)`: if any key is not in `ALLOWED_TASK_PATCH_KEYS`, return `respondError(400, \`Unknown task patch field: "${key}"\`, 'INVALID_TASK_PATCH')`.
  3. Validate `title`, `status`, `priority`, and `details` into staged local variables (`nextTitle`, `nextStatus`, `nextPriority`, `nextDetails`, `clearDetails`) **without touching `task`**.
  4. Only after **all** fields pass validation, apply the staged updates to `task`, then call `await persistState()`, rolling back via `prevSnapshot` + `hadDetails` if persistence fails.

### Patch 1.2 (`PROD-03`) — `src/core/db/sqlStateStore.ts` (L315–345, L370–375)
- **BEFORE (verified bug):**
```ts
      if (taskRows.length > 0) {
        // ...
        snapshot.tasks = hydratedTasks;
      }
```
  When all tasks are deleted (`0` rows), `snapshot.tasks` is `undefined`, causing `apiEngine.ts` L383 to keep `INITIAL_WORKSPACE_TASKS`!
- **AFTER (exact patch plan):**
  1. Detect whether the database has already been persisted at least once:
     `const hasPersistedState = configRows.length > 0 || pageConfigRows.length > 0 || chatRows.length > 0 || messageRows.length > 0 || taskRows.length > 0 || profileRows.length > 0;`
  2. Always hydrate `snapshot.tasks = hydratedTasks` whenever `taskRows.length > 0 || hasPersistedState`.
     - Fresh empty DB (`hasPersistedState === false`): `load()` returns `null` -> `apiEngine` seeds defaults.
     - Initialized DB where user deleted all tasks (`hasPersistedState === true`, `taskRows.length === 0`): `snapshot.tasks = []` -> `apiEngine` sets `tasks = []` cleanly and never resurrects default tasks!

### Patch 1.3 (`PROD-06`) — `src/core/db/sqlStateStore.ts`, `src/core/db/nodeDbAdapter.ts`, `functions/api/edgeDbAdapter.ts`, `src/core/apiEngine.ts`
- **BEFORE (verified gap):**
  - `sqlStateStore.ts` L414–536 & L601–770 interpolate `NOT IN (${ids.join(', ')})` and `NOT IN (${escapedPageIds.join(', ')})` directly into SQL strings.
  - `apiEngine.ts` L945 & L1001 run read/health persistence calls outside `withMutationLock`, which can interleave with shared `txClient` / `inTransaction` on `pg` / Neon connectors.
- **AFTER (exact patch plan):**
  1. In `sqlStateStore.ts`, add helper `buildPlaceholders(count: number): string` (`Array.from({ length: count }, () => '?').join(', ')`) and pass `ids` / `pageIds` as bound parameters to every `DELETE ... NOT IN (${buildPlaceholders(...)})` statement (both transactional and D1 batch paths).
  2. In `apiEngine.ts`, coordinate persistence reads (`ensureHydrated` / `persistence.ping`) through the same `mutationQueue` serialization helper (renamed `withPersistenceLock` or guarding `load()`/`ping()` behind `mutationQueue` when persistence is configured) so concurrent `GET` / `GET /api/health` calls never interleave with an active `BEGIN..COMMIT` transaction on `pg` or Neon HTTP connectors.
  3. In `nodeDbAdapter.ts` (`createPgPoolConnector`) and `edgeDbAdapter.ts` (`createNeonHttpConnector`), guard `begin`/`commit`/`rollback` state cleanly and reject nested transaction starts explicitly rather than silently clobbering `txClient` / `pendingTxQueries`.

### Patch 1.4 (`PROD-08`) — `src/App.Config.ts` (L494–698)
- **BEFORE (verified bug):** `validateAppConfigPatch()` checks `ALLOWED_TOP_LEVEL_KEYS`, but does not check unknown keys inside `input.site`, `input.routing`, `input.popup`, or `input.profiles`.
- **AFTER (exact patch plan):**
  1. Define section allowlists:
     - `ALLOWED_SITE_KEYS = new Set(['appName', 'defaultChatId'])`
     - `ALLOWED_ROUTING_KEYS = new Set(['defaultView', 'activeEntryPageId', 'activeTrgPageId', 'triggerTargetMap', 'allowUrlOverride', 'autoTrgRouting', 'autoTrgRoutingDelayMs'])`
     - `ALLOWED_POPUP_KEYS = new Set(['enabled', 'autoShowOnEntry', 'autoShowDelayMs', 'continueLabel', 'showTargetSelector', 'showWorkspaceShortcut'])`
     - `ALLOWED_PROFILES_KEYS = new Set(['defaultMode', 'defaultScope', 'randomizeOnReload', 'apiTimeoutMs'])`
  2. Add a small helper `findUnknownSectionKey(obj, allowed)` and return `{ ok: false, error: \`Unknown ${section} field "${unknownKey}".\` }` if any unrecognized or prototype key is present.

---

## PHASE 02 PATCHES — Security, Rate-Limiting, Server Lifecycle & Edge/ZIP Hardening

### Patch 2.1 (`PROD-04`, `PROD-05`) — `src/core/apiEngine.ts` (L68–80, L245–265, L977–988)
- **BEFORE (verified bugs):**
  - `extractClientIpKey()` unconditionally trusts `cf-connecting-ip` and leftmost `x-forwarded-for`.
  - L979 compares `provided !== expectedAuthToken` with standard non-constant-time equality.
- **AFTER (exact patch plan):**
  1. Add `timingSafeStringEqual(a: string, b: string): boolean` using `TextEncoder` + fixed-length XOR loop over `Math.max(aBytes.length, bBytes.length)` (pure Web Standard, zero `node:` imports).
  2. Add `trustProxyHeaders?: boolean` to `CreateApiEngineOptions` (default `false`; Cloudflare Edge handler passes `trustProxyHeaders: true`).
  3. In `extractClientIpKey(request, trustProxyHeaders)`:
     - When `trustProxyHeaders` is `true` (Cloudflare Edge): read `cf-connecting-ip`, else leftmost `x-forwarded-for`, else `'local'`.
     - When `trustProxyHeaders` is `false` (Express default): read internal `x-messenger-client-ip` set authoritatively by `server.ts` from `req.ip` (ignoring spoofed client `cf-connecting-ip` / `x-forwarded-for` headers), falling back to `'local'`.

### Patch 2.2 (`PROD-04`, `PROD-05`, `PROD-09`) — `server.ts` (L52–78, L95–108, L183–225)
- **BEFORE (verified bugs):**
  - Trailing `...options` spread at L77 shadows env defaults when explicit `undefined` values exist.
  - L104 preserves spoofed client `cf-connecting-ip` / `x-forwarded-for`.
  - L191 serves `200 index.html` for missing `/assets/*` files.
  - L216–222 `httpServer.close()` can hang indefinitely on keep-alive sockets and doesn't close Vite or exit cleanly.
- **AFTER (exact patch plan):**
  1. Build clean `definedOptions` (stripping `undefined` entries) or spread `...options` *before* explicit env-merged keys so `options.apiAuthToken ?? env.API_AUTH_TOKEN?.trim()` is never overwritten by `undefined`.
  2. In `/api` Express bridge, always set `headers.set('x-messenger-client-ip', req.ip || req.socket?.remoteAddress || 'local')` (deleting any client-supplied `x-messenger-client-ip` first) so `apiEngine` uses Express's authoritative `req.ip` (honoring `app.set('trust proxy', ...)` when configured).
  3. Before `app.get('*', ...)`, add `app.use('/assets', (_req, res) => { res.status(404).type('text/plain').send('Asset not found'); });`.
  4. Upgrade `handleShutdownSignal`: store `viteServer` ref in dev, call `httpServer.closeIdleConnections?.()`, close `viteServer?.close()`, wait for `httpServer.close()` + `disposeOnce()` with a `5000ms` `.unref()` forced-exit fallback (`process.exit(0)` on clean shutdown when `isMainModule`).

### Patch 2.3 (`PROD-05`) — `functions/api/[[path]].ts` (L128–145)
- **BEFORE (verified bug):** `if (options.persistence) { return defaultMemoryEngine; }` ignores `context.env.API_AUTH_TOKEN`, `CORS_ALLOWED_ORIGIN`, `REQUIRE_AUTH_FOR_READS`, `RATE_LIMIT_MAX_MUTATING_PER_MIN`.
- **AFTER (exact patch plan):**
  - Key custom-persistence engines by the same security `cacheKey` (using `buildRuntimeEngineOptions(context.env)` + `trustProxyHeaders: true`) so `context.env` security flags are always enforced.

### Patch 2.4 (`PROD-10`) — `public/_headers` (L1–13) & `manage/zip.js` (L31–91)
- **BEFORE (verified gaps):**
  - `public/_headers` lacks `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy`, and `/src/pages/*` cache headers.
  - `manage/zip.js` has no bounds check, inflation size cap, or CRC-32 check.
- **AFTER (exact patch plan):**
  1. `public/_headers`: Add `X-Frame-Options: SAMEORIGIN` and `Permissions-Policy: camera=(), microphone=(), geolocation=()` under `/*`, plus `/src/pages/*` `Cache-Control: public, max-age=86400`.
  2. `manage/zip.js`:
     - Add constants `MAX_ZIP_ENTRIES = 5000`, `MAX_ENTRY_UNCOMPRESSED_BYTES = 20 * 1024 * 1024`, `MAX_TOTAL_UNCOMPRESSED_BYTES = 50 * 1024 * 1024`.
     - Validate `cdOffset`, `localOffset`, `dataStart`, and `dataStart + compSize <= bytes.length` and `totalEntries <= MAX_ZIP_ENTRIES` before slicing.
     - Read stream chunks in `inflateRaw(bytes, maxBytes)` aborting immediately if decompressed bytes exceed limit.
     - Verify `crc32(extractedBytes) === expectedCrc` (from central directory header `cdOffset + 16`) for every entry, throwing a clear error on CRC mismatch.

---

## PHASE 03 PATCHES — Frontend Config Hydration, Error Visibility & UX Reliability

### Patch 3.1 (`PROD-01`) — `src/App.tsx` (L112–255, L331–357)
- **BEFORE (verified bug):** `useEffect` at L331 writes `?view=...&entry=...&trg=...&chat=...` immediately after mount render, causing `hydrateFromApi()` L220 `readUrlRoutingOverrides(...)` to see those self-written params and ignore persisted server `routing` config; `defaultChatId` is also never hydrated.
- **AFTER (exact patch plan):**
  1. Capture initial boot URL params once before any `replaceState` runs (`initialUrlOverridesRef = useRef<UrlRoutingOverrides>(readUrlRoutingOverrides(true))`) and track `const [hasHydratedConfig, setHasHydratedConfig] = useState(false);`.
  2. Gate the `replaceState` `useEffect` (L331) with `if (!hasHydratedConfig || !appConfig.routing.allowUrlOverride ...) return;`.
  3. Inside `hydrateFromApi()`, evaluate `const urlOverrides = hydratedConfig.routing.allowUrlOverride ? initialUrlOverridesRef.current : {};` and apply `activeEntryPageId`, `activeTrgPageId`, `defaultView`, AND `hydratedConfig.site.defaultChatId` (when valid in hydrated chats and `!urlOverrides.chat`), then set `setHasHydratedConfig(true)` in a `finally` block.

### Patch 3.2 (`PROD-07`) — `src/App.tsx`, `src/pages/entry/WorkspacePage/Page.tsx`, `src/trgCore/TrgPageRenderer.tsx`, `src/pages/trg/windowsLight/Page.tsx`
- **BEFORE (verified gaps):**
  - `hydrateFromApi()` ignores `401`/`503`/network errors.
  - `errorBanner` is never passed to `WorkspacePage` or `TrgPageRenderer`.
  - `WorkspacePage` clears task form / closes edit box without awaiting `onAddTask`/`onUpdateTask`.
  - `Apply Token` in `WorkspacePage` never triggers re-hydration.
  - `handleSelectChat` does not rollback `isUnread` or report errors on API failure.
  - `handleApplyProfiles` labels `401`/`429` as `"Server unavailable"`.
  - `onWindowsLightDecision` ignores failed `handleAddTask`.
- **AFTER (exact patch plan):**
  1. Extract `hydrateFromApi` into a reusable `useCallback` (`refreshFromApi`) invoked on mount AND passed as `onAuthTokenApplied={refreshFromApi}` to `WorkspacePage`. If `chatsRes`, `tasksRes`, or `configRes` fails, dispatch `SET_ERROR_BANNER` with the exact server error (e.g., `401` auth notice or server connectivity error); clear banner when a subsequent hydration succeeds.
  2. Pass `errorBanner={state.errorBanner}` and `onDismissError` to `WorkspacePage` and `TrgPageRenderer` (rendered cleanly inline in `WorkspacePage` & `WindowsLightPage` using the exact existing alert banner styling).
  3. Make `WorkspacePage` `handleSubmit` and `Save Task` `async`, `await` `onAddTask`/`onUpdateTask`, and only clear inputs / close edit mode when result `!== false`; also render a compact `"No tasks match this filter."` state when `visibleTasks.length === 0`.
  4. In `App.tsx` `handleSelectChat`, snapshot `previousChat` before optimistic `SELECT_CHAT`, and on `markChatRead` failure restore `previousChat` + dispatch `SET_ERROR_BANNER`.
  5. In `App.tsx` `handleApplyProfiles`, if `res.status === 401 || res.status === 429 || res.status === 400`, surface the exact `res.error` in `setProfileNotice` without mutating local profiles as `"Server unavailable"`.
  6. Make `onWindowsLightDecision` return `Promise<boolean>` from `handleAddTask`, and in `WindowsLightPage` only display confirmation feedback when `result !== false`.

### Patch 3.3 (`PROD-14`) — `src/core/apiClient.ts` (L58–66) & `src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx` (L38–40, L73–102)
- **BEFORE:** `apiClient.ts` always sends `Content-Type: application/json`; `ChatInfoPanel.tsx` parses the entire `item.text` via `new URL(...)`.
- **AFTER:**
  1. In `apiClient.ts`, only add `'Content-Type': 'application/json'` when `init?.body !== undefined`.
  2. In `ChatInfoPanel.tsx`, extract the first `https?://[^\s]+` URL token from `item.text` via regex (stripping trailing punctuation `.,!?)`) and validate via `new URL(candidate)` (`http:`/`https:` only) so sentences containing URLs render as safe clickable links.

---

## PHASE 04 PATCHES — Default Copy, Package/Test Hygiene & Docs Parity

### Patch 4.1 (`PROD-12`) — `src/components/entryPages/ChatsPage/page.config.tsx` (L73–80) & `src/pages/entry/ChatsPage/page.manifest.json` (L34–40)
- **BEFORE:** `message: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam.'`
- **AFTER:** Replace with clean English prompt copy: `'Welcome to Messenger Workspace. Continue to the Support Center to browse help topics or log a follow-up task, or ignore to keep chatting.'` in both `page.config.tsx` and `page.manifest.json`, then run `npm run pages:sync` to sync `src/generated/pages.manifest.gen.ts`. (Keep `WindowsLightPage` `DEMO-04` mockup intact.)

### Patch 4.2 (`PROD-13`) — `package.json` (L24, L33, L45–54)
- **BEFORE:** `"@types/pg"` in `dependencies` (L33); `"test"` script omits `scripts/manageApp.test.ts` (L24).
- **AFTER:** Move `"@types/pg": "^8.23.1"` into `devDependencies` and update `"test"` to `"tsx --test 'src/**/*.test.ts' 'server.test.ts' 'functions/**/*.test.ts' 'scripts/manageApp.test.ts'"`.

### Patch 4.3 (`PROD-11`, `DEMO-06`) — `docs/api/http-and-edge-api.md`, `docs/reference/configuration.md`, `README.md`, `project/`
- Fix all verified doc parity mismatches:
  - `docs/api/http-and-edge-api.md`: `15` route handlers (L3), `DELETE /api/workspace/tasks/:id` response `{ deletedId, tasks }` (L37), `details?: string | null` + `401`/`415`/`429` error codes (L36).
  - `docs/reference/configuration.md`: `profiles.apiTimeoutMs` `500..60000` (L42), all `12` env vars (L59–64), `&chat=` + live `replaceState`/`popstate` (L22), `InstagramEntryPage` auto-popup (L30), dynamic `PAGE_MANIFESTS` pages (L44–53).
  - `README.md`: `.nvmrc` `22` (L39), document `DEMO-06` (`ChatInfoPanel` -> `Customize chat` static accent label) under `DEMO-01`–`DEMO-06` (L25–33), and updated automated test count.
