# 009 — Full-Codebase Production Forensic Audit Report

> **Audit Mode:** Read-Only Source Verification (Zero Source Edits, Zero Implementation Plan Yet)  
> **Baseline Audited:** `notes/BASELINE/08_DATABASE_VERIFIED_BASELINE_FREEZE.md`  
> **Exclusion Rule Applied:** Seeded mock UI datasets (`CHAT_LIST`, `CALL_HISTORY`, `DemoDesk` copy, `Lorem ipsum` placeholders, and `randomuser.me` / `girl-01..12` sample profiles) are treated strictly as intentional mock UI content — **not** reported as bugs.  
> **Verification Standard:** Every finding below is backed by exact file paths, exact line numbers, and verbatim code snippets inspected directly on disk.

---

## Executive Truth Summary

| Metric | Verified Count | Scope Covered |
| :--- | :---: | :--- |
| **Total Verified Production Findings** | **18** | Full-stack (`server.ts`, `src/core/`, `src/core/db/`, `functions/api/`, `src/entryPages/`, `src/trgpages/`, `src/components/`, `index.html`, `docs/`, `notes/`) |
| **Group A — Database (`db0`), Persistence & Concurrency** | **7** | `sqlStateStore.ts`, `nodeDbAdapter.ts`, `edgeDbAdapter.ts`, `kvStateStore.ts`, `[[path]].ts`, `apiEngine.ts`, `db0` connectors |
| **Group B — Security, Auth, CORS & Node Server Gaps** | **3** | `/api/*` endpoints, `server.ts`, `apiEngine.ts`, `App.tsx`, `apiClient.ts`, `App.Config.ts` |
| **Group C — Dead/Unwired UI, Demo-Only Flows & Routing** | **6** | `ChatsPage`, `InstagramEntryPage`, `WorkspacePage`, `SupportPage`, `windowsLight`, unused `*Popup.tsx`, `App.tsx` |
| **Group D — Infrastructure & Doc-vs-Code Parity** | **2** | `index.html`, `server.ts` static caching, `README.md`, `docs/`, `notes/005-*` |

### What Truly Works End-to-End Today vs What Blocks Production
- **Actually Working Core:**
  - Dual-runtime shared API router (`src/core/apiEngine.ts`) running over Express (`server.ts`) and Cloudflare Pages Functions (`functions/api/[[path]].ts`).
  - Single-instance SQLite (`node:sqlite`) and Cloudflare `D1` persistence for `/api/config` (`site`, `routing`, `popup`, `profiles`, `pages`), chat read/mute/messages, and workspace task creation/status cycling — when database storage is healthy and low-concurrency.
  - Responsive 3-column desktop + mobile `ChatsPage` layout, live chat search, `"All" / "Unread" / "Groups" / "Communities"` filtering, composer text & `👍` sending, `SupportPage` variant tabs, `windowsLight` adaptive background + notices, and `WorkspacePage` runtime health/config save form.
- **Production Blockers & Demo/Broken Behavior:**
  - Storage failures (`DB`/`KV`) are silently swallowed while APIs still return HTTP `200`/`201` (`F-01`); PostgreSQL uses a single non-pooled `pg.Client` and Neon caches WebSocket `Client` across Cloudflare Worker requests with zero live SQL tests (`F-02`); writes execute ~35–45 unbatched queries without transactions (`F-03`); every `GET` runs 6 full-table `SELECT`s (`F-04`); read-modify-write races drop concurrent updates (`F-05`); zero authentication protects admin config endpoints (`F-08`); 11 visible chat action icons do nothing (`F-11`); Support ticket `details` are thrown away and failures show fake green success (`F-14`); and 3 exported popup components (`InstagramEntryPopup`, `WorkspaceEntryPopup`, `SupportTrgPopup`) are never rendered anywhere (`F-13`).

---

## 1. Feature & Module Reality Matrix

| Feature / Surface | Real & Working | Partial / Buggy | Demo-Only / Dead | Evidence Reference |
| :--- | :---: | :---: | :---: | :--- |
| Express (`server.ts`) + Cloudflare Pages Functions (`[[path]].ts`) routing | Yes | CORS `OPTIONS`, Node security headers & `trust proxy` incomplete | — | `F-09` |
| Node `node:sqlite` & Cloudflare `D1` snapshot storage | — | Silent catch on failure, N+1 non-transactional writes, stale rows never deleted, race condition | — | `F-01`, `F-03`, `F-04`, `F-05`, `F-06` |
| PostgreSQL (`pg`) & Neon (`@neondatabase/serverless`) adapters | — | Single non-pooled `pg.Client`; Worker isolate caches WS `neon.Client`; `0` live SQL tests | — | `F-02` |
| `GET`/`HEAD /api/health` telemetry | — | Returns hardcoded `ok: true` without pinging DB/KV | — | `F-07` |
| `/api/config` & `/api/workspace/tasks` protection | — | Completely public (zero auth, session, or RBAC) | — | `F-08` |
| Messenger Chat Send / Like / Search / Filter / Read / Mute | Yes | Optimistic mute & task state stay changed if API fails | 11 UI icons dead (`Bell`, `Edit`, `Phone`, `Video`, `MoreHorizontal`, 5 composer tools, header button); `(i)` opens search only | `F-11`, `F-14` |
| `InstagramEntryPage` | Basic inbox & send | Missing error banner, mute toggle, in-chat search, and avatar `fallbackSrc` | `Phone`, `Video`, `Camera` buttons dead; `InstagramEntryPopup` unmounted | `F-11`, `F-12`, `F-13` |
| `SupportPage` ticket submission | Title logged to task API | `details` textarea discarded; shows fake green success if API fails | `SupportTrgPopup` unmounted (`0` callers) | `F-13`, `F-14` |
| `windowsLight` target page | Adaptive bg + open/close popups | — | `Decline`/`Confirm` buttons only set ephemeral local React feedback text | `F-15` |
| `WorkspacePage` controls & tasks | Profile batch apply, add/cycle tasks, partial runtime config save | Missing task edit/delete, missing controls for `site.*`/`defaultView`/`allowUrlOverride`/`profiles.*`/`pages.*` | `WorkspaceEntryPopup` unmounted (`0` callers); `fetchChatMessages` unused | `F-13`, `F-15` |
| Page reload persistence & routing | Reloads persist SQLite/D1 state | Always resets UI back to boot view/entry; `randomizeOnReload: true` mutates global DB on every visit | — | `F-10`, `F-16` |

---

## 2. Detailed Forensic Findings (`F-01` – `F-18`)

---

### Group A — Database (`db0`), Persistence & Concurrency Bugs (`7` Findings)

#### `F-01` — Silent Data-Loss & Complete Error Swallowing on DB / KV Read-Write Failures
- **Severity:** Critical (Production Data Loss)
- **Files:**
  - `src/core/db/sqlStateStore.ts:315-317, 436-446`
  - `src/core/apiEngine.ts:276-278, 291-293`
  - `functions/api/kvStateStore.ts:45-56`
- **Problem:** Every persistence layer catches all database/KV exceptions silently without rethrowing, logging, or flagging failure to `apiEngine`. Consequently, mutating endpoints (`PATCH /api/config`, `POST /api/chats/:id/messages`, `POST /api/workspace/tasks`, etc.) return HTTP `200`/`201` success payloads even when the write failed completely on disk/remote DB.
- **Exact Code Proof:**
```ts
// src/core/db/sqlStateStore.ts:314-318
      return snapshot;
    } catch {
      return null;
    }
  }

// src/core/db/sqlStateStore.ts:436-446
  async function save(snapshot: ApiEngineStateSnapshot): Promise<void> {
    const nextWrite = writeQueue.then(async () => {
      try {
        await writeSnapshot(snapshot);
      } catch {
        // Preserve successful API response if storage write temporarily fails
      }
    });
    writeQueue = nextWrite.catch(() => undefined);
    return nextWrite;
  }

// src/core/apiEngine.ts:281-294
  async function persistState(): Promise<void> {
    if (!persistence) return;
    try {
      await persistence.save({
        appConfig,
        chats,
        profileConfig,
        tasks,
        messagesByChatId: buildThreadsRecord(),
      });
    } catch {
      // Preserve successful API response if storage write fails
    }
  }

// functions/api/kvStateStore.ts:50-57
    async save(snapshot: ApiEngineStateSnapshot): Promise<void> {
      try {
        await kv.put(key, JSON.stringify(snapshot));
      } catch {
        // Keep in-memory response resilient if KV write temporarily fails
      }
    },
```

---

#### `F-02` — Non-Pooled Single `pg.Client`, Worker Isolate WebSocket `neon.Client` Caching, Dead `_dialect` Branch & Zero Live Postgres/Neon SQL Tests
- **Severity:** Critical (PostgreSQL / Cloudflare Neon Outage Risk)
- **Files:**
  - `node_modules/db0/dist/connectors/postgresql.mjs:11-18`
  - `node_modules/db0/dist/connectors/neon.mjs:9-20`
  - `src/core/db/nodeDbAdapter.ts:105-130`
  - `functions/api/edgeDbAdapter.ts:78-92`
  - `functions/api/[[path]].ts:36, 59-87`
  - `src/core/db/sqlStateStore.ts:103-105`
  - `functions/api/cloudflareApi.test.ts:512-513`
  - `server.test.ts:634-654`
- **Problem:**
  1. `db0`'s `postgresql` connector creates **one long-lived `pg.Client`** inside `lazyInstance` (no `pg.Pool`, no reconnect after TCP drop or DB idle timeout). Once that single socket closes, every subsequent Node API DB call rejects until server restart.
  2. `db0`'s `neon` connector creates a **WebSocket `new Client(config)`** (`await client.connect()`), **not** HTTP `neon()` fetch. Yet `functions/api/[[path]].ts` caches `neonEngine` in module-level `neonEnginesByUrl` `Map` across Worker requests, reusing Request A's WebSocket socket in Request B (violating Cloudflare Workers per-request I/O socket rules).
  3. Zero automated tests ever execute SQL against real `postgresql` or `neon` connectors (`cloudflareApi.test.ts` substitutes `nodeSqlite(':memory:')`, and `server.test.ts` only checks `resolveNodePersistence` return metadata). `sqlStateStore.ts` discards `_dialect` immediately (`void _dialect;`).
- **Exact Code Proof:**
```js
// node_modules/db0/dist/connectors/postgresql.mjs:11-18
	const getClient = lazyInstance(async () => {
		const client = new (interopDefault(await importLib(CONNECTOR_NAME, "pg", lib, () => import("pg")))).Client("url" in config ? config.url : config);
		await client.connect();
		return client;
	});
	const query = async (sql, params) => {
		return (await getClient()).query(normalizeParams(sql), params);
	};

// node_modules/db0/dist/connectors/neon.mjs:9-20
function neonConnector(opts) {
	const { lib, url, ...config } = opts || {};
	const getClient = lazyInstance(async () => {
		if (url) config.connectionString = url;
		if (!config.connectionString && !config.host) throw new Error(`[db0] [${CONNECTOR_NAME}] Missing connection string. Pass \`url\` or a \`host\` to the connector.`);
		const client = new (await (importLib(CONNECTOR_NAME, "@neondatabase/serverless", lib, () => import("@neondatabase/serverless")))).Client(config);
		await client.connect();
		return client;
	});
	const query = async (sql, params) => {
		return (await getClient()).query(normalizeParams(sql), params);
	};
```
```ts
// functions/api/[[path]].ts:36, 61-79
  const neonEnginesByUrl = new Map<string, ApiEngine>();
...
      let neonEngine = neonEnginesByUrl.get(normalizedUrl);
      if (!neonEngine) {
        try {
          const neonFactory =
            createNeonPersistenceOverride ?? createNeonPersistence;
          neonEngine = createApiEngine({
            ...
            persistence: neonFactory(normalizedUrl),
          });
          ...
          neonEnginesByUrl.set(normalizedUrl, neonEngine);

// src/core/db/sqlStateStore.ts:103-105
  const _dialect: SqlDialect =
    options.dialect ?? (db.dialect === 'postgresql' ? 'postgresql' : 'sqlite');
  void _dialect;
```

---

#### `F-03` — N+1 Sequential Full-Snapshot Upserts on Every Mutation & Zero Transaction Atomicity
- **Severity:** High (Torn Partial Writes + Edge Latency / Subrequest Exhaustion)
- **Files:**
  - `src/core/db/sqlStateStore.ts:320-434`
  - `functions/api/edgeDbAdapter.ts:39`
- **Problem:** Even a tiny single-row action (marking 1 chat read, cycling 1 task, or sending 1 text message) executes `writeSnapshot()`, which sequentially `await`s **every single row** across all 6 tables (`4` `app_config` + `5` `page_configs` + `9` `chats` + all `chat_messages` + all `workspace_tasks` + `profile_state` = **35 to 45+ round-trip SQL queries per click**) with **zero transaction wrapper** (`BEGIN` / `COMMIT` or D1 `batch()`). Note `edgeDbAdapter.ts:39` even explicitly disables transactions (`capabilityOverrides: { transactions: false }`).
- **Exact Code Proof:**
```ts
// src/core/db/sqlStateStore.ts:320-351, 389-406
  async function writeSnapshot(snapshot: ApiEngineStateSnapshot): Promise<void> {
    await ensureSchema();
    const now = new Date().toISOString();
    const schemaVersion = snapshot.appConfig.schemaVersion ?? 1;

    for (const key of APP_CONFIG_SECTION_KEYS) {
      const valueJson = JSON.stringify(snapshot.appConfig[key]);
      await db.sql`INSERT INTO app_config ...`;
    }
    ...
    for (const [rawChatId, items] of Object.entries(snapshot.messagesByChatId)) {
      const chatId = toSafePositiveInt(Number(rawChatId));
      if (!chatId || !Array.isArray(items)) continue;
      for (const item of items) {
        ...
        await db.sql`INSERT INTO chat_messages ...`;
      }
    }

// functions/api/edgeDbAdapter.ts:36-40
  return {
    name: 'cloudflare-d1',
    dialect: 'sqlite',
    capabilityOverrides: { transactions: false },
    getInstance: () => d1,
```

---

#### `F-04` — Uncached Full 6-Table `SELECT` Sync on Every Single API Request + DDL Re-Run on Transient Errors
- **Severity:** High (Unnecessary Read Amplification on Every `GET`/`POST`/`PATCH`)
- **Files:**
  - `src/core/apiEngine.ts:335`
  - `src/core/db/sqlStateStore.ts:110-143`
- **Problem:** `handleRequest` invokes `await syncFromPersistence()` unconditionally after `/api/health` on **every request** (including read-only `GET /api/chats/4/messages` or `GET /api/config`), triggering `ensureSchema()` plus `Promise.all` across 6 full-table `SELECT` queries (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`) every time. If `ensureSchema()` hits a transient network error, `schemaReadyPromise` resets to `null`, forcing all 6 `CREATE TABLE IF NOT EXISTS` statements to run again.
- **Exact Code Proof:**
```ts
// src/core/apiEngine.ts:335-340
      await syncFromPersistence();

      if (pathname === '/api/config') {
        if (method === 'GET') {
          return jsonResponse({ config: appConfig });
        }

// src/core/db/sqlStateStore.ts:110-142
  async function ensureSchema(): Promise<void> {
    if (!schemaReadyPromise) {
      schemaReadyPromise = (async () => {
        for (const statement of SCHEMA_STATEMENTS) {
          await db.exec(statement);
        }
      })().catch((err) => {
        schemaReadyPromise = null;
        throw err;
      });
    }
    return schemaReadyPromise;
  }

  async function load(): Promise<Partial<ApiEngineStateSnapshot> | null> {
    try {
      await ensureSchema();

      const [
        appConfigRes,
        pageConfigsRes,
        chatsRes,
        messagesRes,
        tasksRes,
        profileRes,
      ] = await Promise.all([
        db.sql`SELECT key, schema_version, value_json FROM app_config`,
        db.sql`SELECT page_id, schema_version, config_json FROM page_configs`,
        db.sql`SELECT id, name, avatar, fallback_avatar, last_msg, time, has_blue_dot, is_unread, is_muted, is_missed_call, chat_category, is_active FROM chats ORDER BY sort_order ASC, id ASC`,
        db.sql`SELECT id, chat_id, kind, date, time, text, sender FROM chat_messages ORDER BY chat_id ASC, id ASC`,
        db.sql`SELECT id, title, linked_chat_id, status, priority FROM workspace_tasks ORDER BY sort_order ASC, id DESC`,
        db.sql`SELECT id, mode, scope, source_used, seed, updated_at FROM profile_state WHERE id = 1`,
      ]);
```

---

#### `F-05` — Concurrent Request & Multi-Isolate Lost-Update Race Condition
- **Severity:** High (Data Overwrite Under Concurrency)
- **Files:**
  - `src/core/apiEngine.ts:198-294, 335-630`
  - `functions/api/kvStateStore.ts:50-56`
- **Problem:** `createApiEngine()` stores mutable shared closure state (`appConfig`, `chats`, `profileConfig`, `tasks`, `messagesByChatId`). When Request A and Request B overlap around `await syncFromPersistence()` -> mutate closure -> `await persistState()`, both read the same stale snapshot and the second full-snapshot overwrite (whether in SQL tables or single JSON key `messenger-clone:api-state:v1` in KV) silently erases Request A's mutation without optimistic locking, ETags, or atomic SQL increments.
- **Exact Code Proof:**
```ts
// src/core/apiEngine.ts:198-223, 335
  let appConfig: GlobalAppConfig = resolveGlobalAppConfig(
    options.initialAppConfig,
    GLOBAL_APP_CONFIG
  );
  ...
  let chats: ChatItem[] = CHAT_LIST.map((chat) => ({ ...chat }));
  let profileConfig: ProfileConfig = createDefaultProfileConfig();
  let tasks: WorkspaceTask[] = INITIAL_WORKSPACE_TASKS.map((task) => ({
    ...task,
  }));
  const messagesByChatId = new Map<number, ServerThreadItem[]>();
  ...
      await syncFromPersistence();
```

---

#### `F-06` — Missing Stale-Row `DELETE` Reconciliation & Unused `schema_version` Column
- **Severity:** Medium (Orphan Rows & Zero Schema Evolution Support)
- **Files:**
  - `src/core/db/schema.ts:23-35`
  - `src/core/db/sqlStateStore.ts:136-199, 325-421`
- **Problem:**
  1. `writeSnapshot()` only executes `INSERT ... ON CONFLICT DO UPDATE` and never deletes removed/missing IDs from `chats`, `chat_messages`, `workspace_tasks`, or `page_configs`. If records are deleted or reduced in memory, orphaned rows reappear on reload.
  2. `app_config` and `page_configs` define and `SELECT` `schema_version`, but `load()` never reads `row.schema_version` or runs any version migration hook.
- **Exact Code Proof:**
```sql
-- src/core/db/schema.ts:23-35
  CREATE TABLE IF NOT EXISTS app_config (
  key TEXT PRIMARY KEY,
  schema_version INTEGER NOT NULL DEFAULT 1,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
)
```
```ts
// src/core/db/sqlStateStore.ts:136-137, 166-190
        db.sql`SELECT key, schema_version, value_json FROM app_config`,
        db.sql`SELECT page_id, schema_version, config_json FROM page_configs`,
...
        for (const row of appConfigRows) {
          const key = typeof row.key === 'string' ? row.key : '';
          ...
          const parsed = safeJsonParseObject(row.value_json);
          if (parsed) {
            partialConfig[key] = parsed;
          }
        }
```

---

#### `F-07` — `/api/health` Hardcodes `ok: true` Without Probing Database or KV Connectivity
- **Severity:** Medium (False-Green Monitoring / Readiness Probes)
- **Files:** `src/core/apiEngine.ts:315-335`
- **Problem:** `HEAD /api/health` and `GET /api/health` return `200 { ok: true, storageMode }` *before* `syncFromPersistence()` or any lightweight DB/KV health query runs. Even with invalid SQLite permissions or unreachable PostgreSQL/Neon credentials, monitoring reports healthy `200 OK`.
- **Exact Code Proof:**
```ts
// src/core/apiEngine.ts:325-335
      if (method === 'GET' && pathname === '/api/health') {
        return jsonResponse({
          ok: true,
          service: 'messenger-clone-api',
          runtime: options.runtimeLabel ?? 'web-standard',
          storageMode: resolvedStorageMode,
          timestamp: new Date().toISOString(),
        });
      }

      await syncFromPersistence();
```

---

### Group B — API Security, Auth, CORS & Node Server Production Gaps (`3` Findings)

#### `F-08` — Zero Authentication / Authorization / RBAC on Any `/api/*` Route
- **Severity:** Critical (Public Unauthenticated Admin & Data Writes)
- **Files:** `src/core/apiEngine.ts:337-630`, `docs/coverage-and-qa-report.md:61`
- **Problem:** Every route (`PATCH /api/config`, `POST /api/chats/profiles`, `POST /api/chats/:id/messages`, `PATCH /api/chats/:id/read`, `PATCH /api/chats/:id/mute`, `POST /api/workspace/tasks`, `PATCH /api/workspace/tasks/:id`) executes without bearer tokens, cookies, signatures, or admin authentication. Any anonymous client can alter global `appConfig.routing`, enable/redirect `autoTrgRouting`, overwrite `pages` config, or spam messages/tasks.
- **Exact Code Proof:**
```ts
// src/core/apiEngine.ts:341-356
        if (method === 'PATCH') {
          const bodyRes = await readJsonBody(request);
          if (!bodyRes.ok) return bodyRes.response;
          const payload =
            '__nonObjectPayload' in bodyRes.value
              ? bodyRes.value.__nonObjectPayload
              : bodyRes.value;
          const validation = validateAppConfigPatch(payload);
          if (!validation.ok) {
            return errorResponse(400, validation.error, 'INVALID_APP_CONFIG');
          }
          appConfig = resolveGlobalAppConfig(validation.patch, appConfig);
          await persistState();
          return jsonResponse({ config: appConfig });
        }
```

---

#### `F-09` — Node/Express Server Production Hardening Gaps (Headers, Rate Limit, Proxy, Shutdown, CORS, Body Check)
- **Severity:** High (Node/VPS/cPanel Security & Operational Reliability)
- **Files:** `server.ts:20-53, 89-113, 130-149`, `src/core/apiEngine.ts:139-189, 303-313`
- **Problem:**
  1. `server.ts` sets **no Express security headers** (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `CSP`), because `public/_headers` only works on Cloudflare Pages CDN.
  2. **Zero rate limiting** exists on Express or Cloudflare Worker `/api/*` routes.
  3. Missing `app.set('trust proxy', 1)` causes `req.protocol` (`server.ts:51`) to report `'http'` behind Nginx/cPanel HTTPS termination.
  4. `SyntaxError` middleware (`server.ts:102-108`) is dead code because `express.raw({ type: '*/*' })` (`line 47`) never triggers Express JSON parsing errors.
  5. `httpServer.on('close')` calls `void dispose?.()` without awaiting completion, and there are no `SIGINT`/`SIGTERM` shutdown hooks to flush SQL writes and close DB connections cleanly.
  6. `OPTIONS /api/*` (`apiEngine.ts:303-312`) omits `Access-Control-Allow-Origin` (invalid for real cross-origin CORS preflight), non-`OPTIONS` responses send no CORS headers, and `readJsonBody` accepts non-JSON `Content-Type` headers without validation.
- **Exact Code Proof:**
```ts
// server.ts:47-53, 102-108, 143-149
  app.use('/api', express.raw({ type: '*/*', limit: '100kb' }));

  app.use('/api', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const protocol = req.protocol || 'http';
      const host = req.get('host') || '127.0.0.1';
...
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({
        error: 'Invalid JSON payload',
        code: 'INVALID_JSON',
      } satisfies ApiErrorBody);
      return;
    }
...
  httpServer.on('close', () => {
    const dispose = app.locals.disposePersistence as
      | (() => Promise<void>)
      | undefined;
    void dispose?.();
  });

// src/core/apiEngine.ts:303-313
      if (method === 'OPTIONS' && pathname.startsWith('/api/')) {
        return new Response(null, {
          status: 204,
          headers: {
            Allow: 'GET, POST, PATCH, HEAD, OPTIONS',
            'Access-Control-Allow-Methods': 'GET, POST, PATCH, HEAD, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
            'Cache-Control': 'no-store',
          },
        });
      }
```

---

#### `F-10` — Visitor Reloads Auto-Mutate Shared Global DB Profiles (`randomizeOnReload: true`) + Hardcoded Client Timeout
- **Severity:** Medium (Unintended Shared State Mutation & Ignored Timeout Config)
- **Files:** `src/App.Config.ts:194-195`, `src/App.tsx:234-263`, `src/core/apiClient.ts:14, 21`
- **Problem:** Because `PROFILE_CONFIG_DEFAULTS.randomizeOnReload` is `true`, every normal browser reload calls `POST /api/chats/profiles`, triggering a `randomuser.me` network fetch on the backend and persisting overwritten `chats` names/avatars + `profile_state` into the shared database for **all** users (`GET /api/chats` returns mutated names globally). Additionally, `src/core/apiClient.ts` hardcodes `DEFAULT_TIMEOUT_MS = 8000` and never uses `appConfig.profiles.apiTimeoutMs`.
- **Exact Code Proof:**
```ts
// src/App.Config.ts:191-196
export const PROFILE_CONFIG_DEFAULTS: ProfileDefaultsConfig = {
  defaultMode: 'auto',
  defaultScope: 'all',
  randomizeOnReload: true,
  apiTimeoutMs: 3000,
};

// src/App.tsx:244-262
      // Every page load/reload automatically generates a fresh random USA Girls batch
      ...
      const profileRes = await applyChatProfiles({
        mode: reloadMode,
        scope: reloadScope,
        seed: reloadSeed,
      });

// src/core/apiClient.ts:14, 20-21
const DEFAULT_TIMEOUT_MS = 8000;
...
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
```

---

### Group C — Dead / Unwired UI Controls, Demo-Only Features & Frontend/Routing Bugs (`6` Findings)

#### `F-11` — 11 Unwired Dead Buttons, Miswired `(i)` Button & Mobile-Hidden `ChatInfoPanel`
- **Severity:** High (Major Interactive UI Dead Controls)
- **Files:**
  - `src/components/entryPages/ChatsPage/layout/TopNav.tsx:48-52, 112-119`
  - `src/components/entryPages/ChatsPage/sections/ChatSidebar.tsx:57-59`
  - `src/components/entryPages/ChatsPage/sections/ChatArea.tsx:117-166, 284-290`
  - `src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx:107-109`
  - `src/components/entryPages/ChatsPage/sections/ChatComposer.tsx:36-90, 101-114`
  - `src/entryPages/InstagramEntryPage.tsx:219-224, 277`
- **Problem:** Interactive `<button>` / `<IconButton>` controls render hover/pointer affordances with **no `onClick` handler or feature logic**, `(i)` toggles in-chat text search instead of info panel, and `ChatInfoPanel` is permanently hidden below `md` (`768px`) so mobile users cannot access chat info, mute, links, or Privacy & Support controls:
  1. `TopNav.tsx:48-52`: Facebook logo `<img>` (non-clickable).
  2. `TopNav.tsx:112-119`: Notifications Bell (`badgeCount={13}` hardcoded) — no `onClick`.
  3. `ChatSidebar.tsx:57-59`: `"New message"` (`Edit`) — no `onClick`.
  4. `ChatArea.tsx:117-132`: Active chat header contact `<button>` (`cursor-pointer`) — no `onClick`.
  5. `ChatArea.tsx:135-142`: `"Start a voice call"` (`Phone`) — no `onClick`.
  6. `ChatArea.tsx:143-150`: `"Start a video call"` (`Video`) — no `onClick`.
  7. `ChatArea.tsx:151-166`: `"Conversation information"` `(i)` triggers `onToggleInfoSearch` (in-chat search) instead of `ChatInfoPanel`; `ChatInfoPanel.tsx:109` uses `hidden md:flex` so mobile (`<768px`) cannot open it at all.
  8. `ChatArea.tsx:284-290`: Per-message `"More options"` — no `onClick`.
  9. `ChatComposer.tsx:36-90, 101-114`: Voice clip, Photo/Video, Sticker, GIF, and Emoji picker buttons — all have zero `onClick`.
  10. `InstagramEntryPage.tsx:219-224`: `Voice call` and `Video call` `IconButton`s — zero `onClick`.
  11. `InstagramEntryPage.tsx:277`: `<Camera />` icon is static (non-interactive).
- **Exact Code Proof:**
```tsx
// TopNav.tsx:112-119
        <IconButton
          size="lg"
          variant="neutral"
          badgeCount={13}
          aria-label={config.notificationsLabel}
        >
          <Bell className="w-4 h-4 xl:w-5 xl:h-5" />
        </IconButton>

// ChatSidebar.tsx:57-59
            <IconButton size="md" variant="neutral" aria-label="New message">
              <Edit className="w-4 h-4 xl:w-5 xl:h-5" />
            </IconButton>

// ChatArea.tsx:135-157
          <IconButton size="md" variant="ghost" aria-label="Start a voice call" ...>
            <Phone ... />
          </IconButton>
          <IconButton size="md" variant="ghost" aria-label="Start a video call" ...>
            <Video ... />
          </IconButton>
          <IconButton
            size="md"
            variant="ghost"
            aria-label="Conversation information"
            onClick={onToggleInfoSearch}
```

---

#### `F-12` — `InstagramEntryPage` Missing Error Banner, Mute Action, In-Chat Search & 3-Stage Avatar Fallback
- **Severity:** Medium (Broken Parity & Hidden Errors on Instagram Entry Provider)
- **Files:**
  - `src/entryPages/InstagramEntryPage.tsx:25-61, 137-142, 195, 238, 256-260`
  - `src/components/entryPages/InstagramEntryPage/ui/Avatar.tsx:5-12, 29-68`
  - `src/App.tsx:358`
- **Problem:** When `activeEntryPageId === 'instagram-direct'`, `App.tsx:358` still dispatches `SET_ERROR_BANNER` on message failure, but `InstagramEntryPageProps` omits `errorBanner`, `onDismissError`, `onToggleMute`, and `isInChatSearchOpen`, silently hiding API errors from the user. In addition, `InstagramEntryPage/ui/Avatar.tsx` does not accept `fallbackSrc`, skipping the local 3-stage avatar fallback cascade implemented in `ChatsPage/ui/Avatar.tsx`.
- **Exact Code Proof:**
```tsx
// src/entryPages/InstagramEntryPage.tsx:25-42
export interface InstagramEntryPageProps {
  chats: ChatItem[];
  activeChat: ChatItem | null;
  threadItems: ThreadItem[];
  searchQuery: string;
  messageDraft: string;
  mobileShowThread: boolean;
  onSelectChat: (id: number) => void;
  onBackToList: () => void;
  onSearchChange: (query: string) => void;
  onResetFilters: () => void;
  onMessageDraftChange: (draft: string) => void;
  onSendMessage: (text: string) => void;
  onSendLike: () => void;
  onOpenWorkspace: () => void;
  onOpenEntryPopup?: (sourceTrigger?: string) => void;
  pageConfig?: InstagramPageConfig;
}

// src/components/entryPages/InstagramEntryPage/ui/Avatar.tsx:5-12
export interface AvatarProps {
  src: string;
  alt: string;
  size?: AvatarSize;
  isOnline?: boolean;
  className?: string;
  imgClassName?: string;
}
```

---

#### `F-13` — 3 Exported Popup Components Unmounted (`0` Callers) + `fetchChatMessages` Dead Client SDK Function
- **Severity:** Medium (Config-Backed Dead Code Misleading Maintainers)
- **Files:**
  - `src/components/entryPages/InstagramEntryPage/entryPopup.tsx`
  - `src/components/entryPages/WorkspacePage/entryPopup.tsx`
  - `src/components/trgpages/SupportPage/trgPopup.tsx`
  - `src/core/apiClient.ts:157-161`
- **Problem:** Full-repo `grep` confirms **zero runtime imports or JSX renders** for `InstagramEntryPopup`, `WorkspaceEntryPopup`, and `SupportTrgPopup`. Although `App.Config.ts` and `page.config.tsx` store `entryPopup` / `trgPopups` configs for `instagram-direct`, `workspace-control`, and `support-center`, none of those three pages ever mount their dedicated popup components. (`InstagramEntryPopup` and `WorkspaceEntryPopup` also retain unaligned `font-serif` / `bg-[#7da5ff]` / `rounded-[16px]` styles.) Likewise, `fetchChatMessages` (`apiClient.ts:157`) is exported with zero callers anywhere in `src/`.
- **Exact Verification Command Output:**
```text
$ grep -rnE "InstagramEntryPopup|WorkspaceEntryPopup|SupportTrgPopup|fetchChatMessages" src functions server.ts
src/components/trgpages/SupportPage/trgPopup.tsx:52:export function SupportTrgPopup({
src/components/trgpages/SupportPage/trgPopup.test.ts:3:import { resolveSupportTrgPopup, SUPPORT_TRG_POPUPS } from './trgPopup';
src/components/entryPages/InstagramEntryPage/entryPopup.tsx:14:export function InstagramEntryPopup({
src/components/entryPages/WorkspacePage/entryPopup.tsx:14:export function WorkspaceEntryPopup({
src/core/apiClient.ts:157:export function fetchChatMessages(chatId: number) {
```

---

#### `F-14` — Support Ticket `details` Textarea Silently Thrown Away & Optimistic UI Fake Success on API Failure
- **Severity:** High (User Input Loss & False Success Confirmation)
- **Files:**
  - `src/trgpages/SupportPage.tsx:58-76, 192-213`
  - `src/App.tsx:361-384`
- **Problem:**
  1. `SupportPage` collects rich ticket description text in `<textarea value={details}>` (`lines 192-199`), then clears `setDetails('')` (`line 75`), **without passing `details` into `onSubmitTicket(ticketTitle, activeChat?.id)`** (`line 72`) or storing a description field in `/api/workspace/tasks`. User-typed ticket details disappear permanently.
  2. `handleAddTask`, `handleToggleMute`, and `handleCycleTaskStatus` (`App.tsx:361-384`) silently fall back to local reducer state when API calls return `res.ok === false`, showing no error banner/toast, and `SupportPage` immediately sets `setSubmittedTitle(ticketTitle)` displaying a green `"Ticket logged"` confirmation even when the backend failed or is offline.
- **Exact Code Proof:**
```tsx
// src/trgpages/SupportPage.tsx:63-76
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = subject.trim();
    if (!trimmed) {
      setErrorMsg(pageConfig.form.emptySubjectError);
      return;
    }
    setErrorMsg('');
    const ticketTitle = `[Support: ${targetRouteMeta.category}] ${trimmed}`;
    onSubmitTicket(ticketTitle, activeChat?.id);
    setSubmittedTitle(ticketTitle);
    setSubject('');
    setDetails('');
  };

// src/App.tsx:369-384
  const handleAddTask = async (title: string, linkedChatId?: number) => {
    const res = await createWorkspaceTask(title, linkedChatId);
    if (res.ok) {
      dispatch({ type: 'UPDATE_TASK', task: res.data.task });
      return;
    }
    dispatch({ type: 'ADD_TASK', title, linkedChatId });
  };

  const handleCycleTaskStatus = async (taskId: number) => {
    dispatch({ type: 'CYCLE_TASK_STATUS', taskId });
    const res = await cycleWorkspaceTask(taskId);
    if (res.ok) {
      dispatch({ type: 'UPDATE_TASK', task: res.data.task });
    }
  };
```

---

#### `F-15` — `windowsLight` Demo-Only Ephemeral Dialog Actions & Incomplete `WorkspacePage` Controls
- **Severity:** Medium (Demo-Only Target Interaction & Incomplete Admin Controls)
- **Files:**
  - `src/trgpages/windowsLight.tsx:85-90`
  - `src/entryPages/WorkspacePage.tsx:259-458, 635-687`
- **Problem:**
  1. `WindowsLightPage`'s `onDeny` / `onAllow` handlers only write ephemeral local React text (`actionFeedback`) with no callback, telemetry, API event, or workflow action.
  2. In `WorkspacePage.tsx`:
     - Runner switcher selects (`lines 259-301`) mutate ephemeral React state only (`onSelectEntryPage`, `onSelectTrgPage`), separate from `"Save Runtime Config"` (`lines 306-458`), creating confusion about what actually persists.
     - The Runtime Config card only edits 5 of `App.Config.ts`'s fields (`autoTrgRouting`, `autoTrgRoutingDelayMs`, `popup.enabled`, `popup.autoShowOnEntry`, `popup.autoShowDelayMs`) — exposing zero controls for `site.*`, `routing.defaultView`, `routing.allowUrlOverride`, `popup.continueLabel`, `profiles.*` defaults, or any `pages.*` labels.
     - Workspace tasks (`lines 635-687`) support create and status cycle only — no delete or edit UI/endpoint exists.
- **Exact Code Proof:**
```tsx
// src/trgpages/windowsLight.tsx:85-90
              onDeny={() => {
                setActionFeedback(pageConfig.mainDialogPopup.denyFeedback);
              }}
              onAllow={() => {
                setActionFeedback(pageConfig.mainDialogPopup.allowFeedback);
              }}
```

---

#### `F-16` — No Browser URL History Sync on Navigation/Reload, Boot Config Flash, Desynced Popup Target & Dual Competing Timers
- **Severity:** High (UX Navigation Reset & Timing Conflicts)
- **Files:** `src/App.tsx:73-149, 186-221, 291-320, 665-672`, `src/entryPages/ChatsPage.tsx:96-120`
- **Problem:**
  1. Navigation uses React reducer `activeView` (`'chats' | 'workspace' | 'support'`) and `activeChatId` without `window.history.pushState` / `popstate` sync. Refreshing from `WorkspacePage`, `SupportPage`, `WindowsLightPage`, or a specific chat always drops back to boot defaults.
  2. `createBootWorkspaceState()` initializes from static `GLOBAL_APP_CONFIG` (`lines 95-142`), then `hydrateFromApi()` overrides routes after `/api/config` returns, causing an initial render flash when DB config differs from bundle defaults; `hydrateFromApi()` also updates `activeTrgPageId` (`lines 206-209`) without syncing `state.entryPopup.targetPageId`.
  3. `App.tsx:291-320` (`autoTrgRouting`, `5000ms` default) and `ChatsPage.tsx:96-120` (`ChatsEntryPopup`, `2500ms` default) run two independent timers; furthermore `ChatsPage` `onAcceptTimedEntryPopup` (`App.tsx:665-672`) switches view directly to `'support'` without syncing `entryPopup` state.
- **Exact Code Proof:**
```tsx
// src/App.tsx:201-210
        if (
          !urlOverrides.trg &&
          hydratedConfig.routing.activeTrgPageId !==
            GLOBAL_APP_CONFIG.routing.activeTrgPageId
        ) {
          dispatch({
            type: 'SET_TRG_PAGE',
            trgPageId: hydratedConfig.routing.activeTrgPageId,
          });
        }
```

---

### Group D — Infrastructure & Doc-vs-Code Parity Mismatches (`2` Findings)

#### `F-17` — Placeholder Root HTML Metadata & Missing Express Static Cache Headers
- **Severity:** Low / Operational Polish
- **Files:** `index.html:12, 14`, `server.ts:132-137`
- **Problem:**
  1. `index.html` retains template placeholder meta descriptions (`"Messenger UI clone imported from HTML template."`) that conflict with the production workspace description in `README.md`.
  2. In `NODE_ENV=production`, `server.ts` mounts `express.static(distDir)` with default options and `res.sendFile(.../index.html)` with no `Cache-Control: no-store` on HTML fallback or immutable caching on hashed `/assets/*` bundles.
  *(Note as architecture baseline fact rather than bug: dark theme CSS variables, PWA `manifest.json`/Service Worker, and a global Toast manager do not exist in the current repository.)*
- **Exact Code Proof:**
```html
<!-- index.html:11-15 -->
    <title>Messenger Clone</title>
    <meta name="description" content="Messenger UI clone imported from HTML template." />
    <meta property="og:title" content="Messenger Clone" />
    <meta property="og:description" content="Messenger UI clone imported from HTML template." />
```

---

#### `F-18` — Verified Markdown & FeatureList vs Actual Code Mismatches
- **Severity:** Medium (Stale Engineering Records & Overstated Production Claims)
- **Files:**
  - `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md:22, 26-27, 50, 88`
  - `README.md:17-21, 79`
  - `docs/coverage-and-qa-report.md:32, 41`
- **Verified Discrepancies:**
  1. `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md:22, 26-27` cites nonexistent line numbers in `server.ts` (`lines 98-156`, `158-203`, `205-266`), whereas `server.ts` is only **164 lines** total after `apiEngine.ts` extraction, and lists Support ticket/Mute/Read persistence as unconditionally verified without recording silent API failure fallback (`F-14`) or missing auth (`F-08`).
  2. `README.md:20-21` and `docs/coverage-and-qa-report.md:41` present Node PostgreSQL and Cloudflare Neon PostgreSQL as production-verified alongside SQLite/D1, whereas **zero tests execute SQL against `pg` or `@neondatabase/serverless`**, `pg` lacks pooling, and Cloudflare Neon reuses WebSocket clients across Worker requests (`F-02`).
  3. `README.md:79` lists `OPTIONS /api/* — Preflight & capability headers`, without disclosing that `Access-Control-Allow-Origin` is absent (`F-09`).
  4. `docs/coverage-and-qa-report.md:32` catalogs `InstagramEntryPopup`, `WorkspaceEntryPopup`, `SupportTrgPopup`, and `fetchChatMessages` as active UI/SDK components even though `0` production pages import or render them (`F-13`).

---

## 3. Recommended Phase Grouping Preview (Audit Summary Only — Not an Implementation Plan)

To resolve all **18** verified production findings cleanly without Scope Creep or UI regressions, the fixes naturally group into **6 sequential phases**:

1. **Phase 01 — Database Reliability & Error Propagation (`F-01`, `F-03`, `F-04`, `F-06`, `F-07`)**: Remove silent error swallowing (`503`/diagnostics), add batched/dirty SQL writes + transactions, remove full-table `SELECT *` on read routes, reconcile deletions/schema migrations, and probe real DB/KV connectivity in `/api/health`.
2. **Phase 02 — True Multi-DB Adapter Hardening & Live SQL Verification (`F-02`, `F-05`)**: Switch Node Postgres from single `pg.Client` to `pg.Pool`, use per-request HTTP/fetch Neon adapter (`neon()`) on Cloudflare Workers instead of isolate-cached WebSocket `Client`, add optimistic concurrency/serialization, and verify live SQL integration tests.
3. **Phase 03 — API Auth, Express Security & Global Reload Safety (`F-08`, `F-09`, `F-10`)**: Protect mutating/admin `/api/*` endpoints with session/token auth, add Express security headers/rate-limiting/`trust proxy`/graceful DB shutdown/proper CORS + JSON `Content-Type` checks, stop anonymous reloads from mutating global DB profiles (`randomizeOnReload`), and honor configured API timeouts.
4. **Phase 04 — Dead UI Wiring, Instagram Parity & Support/Error Feedback (`F-11`, `F-12`, `F-13`, `F-14`)**: Wire or remove dead UI action buttons cleanly, fix `(i)` & mobile Chat Info access, add Instagram error banner + mute + search + `fallbackSrc`, persist Support ticket `details` and remove fake offline green success, and resolve unused `*Popup.tsx` / `fetchChatMessages`.
5. **Phase 05 — URL History Sync, Workspace Completeness & Boot/Timer Consolidation (`F-15`, `F-16`)**: Add `history.pushState`/`popstate` view/chat reload preservation, complete `WorkspacePage` runtime & task CRUD controls, fix boot config hydration desync, and unify competing auto-popup / `autoTrgRouting` timers.
6. **Phase 06 — Infra Polish & Forensic Doc-vs-Code Parity Sync (`F-17`, `F-18`)**: Update `index.html` meta + Node `dist/` cache-control headers, then synchronize `README.md`, `docs/`, `project/`, and `notes/` strictly to verified source behavior.
