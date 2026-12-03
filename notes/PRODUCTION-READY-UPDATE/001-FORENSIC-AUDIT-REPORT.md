# 001 — Production-Readiness Forensic Audit Report & Per-Phase Scope Locks (`F-01` – `F-18`)

**Anchored Baseline:** [`../BASELINE/09_PRE_PRODUCTION_AUDIT_BASELINE_FREEZE.md`](../BASELINE/09_PRE_PRODUCTION_AUDIT_BASELINE_FREEZE.md)  
**Primary Audit Reference:** [`../009-PRODUCTION-FORENSIC-AUDIT-REPORT.md`](../009-PRODUCTION-FORENSIC-AUDIT-REPORT.md)  
**Exclusion Rule:** Seeded mock UI datasets (`CHAT_LIST`, `CALL_HISTORY`, `DemoDesk` text, `Lorem ipsum`, and `randomuser.me` / `girl-01..12` profiles) are intentional mockup dataset fixtures and are **not** included as bugs.

---

## 1. Master Audit Inventory (`18` Verified Findings Matched to `Baseline 09`)

| ID | Layer | Summary of Verified Bug / Gap | Exact Source Path & Line Proof | Assigned Phase |
| :---: | :--- | :--- | :--- | :---: |
| **`F-01`** | DB / Persistence | Silent error swallowing in `sqlStateStore.save()` / `load()`, `kvStateStore.save()` / `load()`, and `apiEngine.ts` returns HTTP `200`/`201` even when DB/KV writes fail completely | `src/core/db/sqlStateStore.ts:315-317, 436-446`, `src/core/apiEngine.ts:276-278, 291-293`, `functions/api/kvStateStore.ts:45-56` | **Phase 01** |
| **`F-02`** | DB / Connectors | `db0` `postgresql` creates single non-pooled `pg.Client`; `db0` `neon` creates WebSocket `Client` cached across Cloudflare Worker requests in `neonEnginesByUrl`; `_dialect` discarded (`void _dialect;`); `0` live SQL tests on Postgres/Neon | `node_modules/db0/dist/connectors/{postgresql,neon}.mjs`, `src/core/db/nodeDbAdapter.ts:105-130`, `functions/api/edgeDbAdapter.ts:78-92`, `functions/api/[[path]].ts:36, 59-87`, `src/core/db/sqlStateStore.ts:103-105` | **Phase 02** |
| **`F-03`** | DB / Atomicity | `writeSnapshot()` executes 35–45+ unbatched row-by-row `INSERT ... ON CONFLICT` queries sequentially on every click with zero transaction (`BEGIN`/`COMMIT` or D1 `batch()`) | `src/core/db/sqlStateStore.ts:320-434`, `functions/api/edgeDbAdapter.ts:39` | **Phase 01** |
| **`F-04`** | DB / Read Sync | `syncFromPersistence()` runs 6 full-table `SELECT` queries on every `GET`/`POST`/`PATCH` request, and re-runs 6 `CREATE TABLE` DDLs after any transient error | `src/core/apiEngine.ts:335`, `src/core/db/sqlStateStore.ts:110-143` | **Phase 01** |
| **`F-05`** | Concurrency | Shared closure state in `createApiEngine` + full-snapshot overwrite creates lost-update races across concurrent requests and Worker isolates | `src/core/apiEngine.ts:198-294, 335-630`, `functions/api/kvStateStore.ts:50-56` | **Phase 02** |
| **`F-06`** | DB / Schema | `writeSnapshot()` never deletes removed rows (`DELETE FROM ... WHERE id NOT IN (...)`); `schema_version` column is selected and ignored | `src/core/db/schema.ts:23-35`, `src/core/db/sqlStateStore.ts:136-199, 325-421` | **Phase 01** |
| **`F-07`** | Telemetry | `GET`/`HEAD /api/health` returns `200 { ok: true }` before probing DB/KV connectivity | `src/core/apiEngine.ts:315-335` | **Phase 01** |
| **`F-08`** | API Security | Zero authentication/authorization on mutating endpoints (`PATCH /api/config`, `POST /api/chats/profiles`, `POST /api/workspace/tasks`, etc.) | `src/core/apiEngine.ts:337-630` | **Phase 03** |
| **`F-09`** | Node / CORS | Missing Express security headers, rate limiting, `trust proxy`, awaited `SIGINT`/`SIGTERM` DB close, `Access-Control-Allow-Origin` on CORS, and JSON `Content-Type` check; dead `SyntaxError` handler | `server.ts:20-53, 89-113, 130-149`, `src/core/apiEngine.ts:139-189, 303-313` | **Phase 03** |
| **`F-10`** | Reload / Timeout | `randomizeOnReload: true` calls `POST /api/chats/profiles` on every visitor browser reload, overwriting global DB chat names/avatars; `apiClient.ts` hardcodes `8000ms` timeout | `src/App.Config.ts:194-195`, `src/App.tsx:234-263`, `src/core/apiClient.ts:14, 21` | **Phase 03** |
| **`F-11`** | UI Controls | 11 interactive buttons have no `onClick`; `(i)` toggles in-chat search instead of info panel; `ChatInfoPanel` is hidden on mobile (`hidden md:flex`) | `TopNav.tsx:48-52, 112-119`, `ChatSidebar.tsx:57-59`, `ChatArea.tsx:117-166, 284-290`, `ChatInfoPanel.tsx:107-109`, `ChatComposer.tsx:36-90, 101-114`, `InstagramEntryPage.tsx:219-224, 277` | **Phase 04** |
| **`F-12`** | Instagram Parity | `InstagramEntryPage` lacks `errorBanner`, `onDismissError`, `onToggleMute`, `isInChatSearchOpen`, and `Avatar.fallbackSrc` | `src/entryPages/InstagramEntryPage.tsx:25-61`, `src/components/entryPages/InstagramEntryPage/ui/Avatar.tsx:5-12, 29-68`, `src/App.tsx:358` | **Phase 04** |
| **`F-13`** | Unused Modules | `InstagramEntryPopup`, `WorkspaceEntryPopup`, `SupportTrgPopup`, and `fetchChatMessages` have `0` runtime callers | `InstagramEntryPage/entryPopup.tsx`, `WorkspacePage/entryPopup.tsx`, `SupportPage/trgPopup.tsx`, `src/core/apiClient.ts:157` | **Phase 04** |
| **`F-14`** | Support & Tasks | `SupportPage` `details` textarea is discarded; failed `handleAddTask` / `handleToggleMute` / `handleCycleTaskStatus` calls show fake green success or leave UI out of sync with DB | `src/trgpages/SupportPage.tsx:58-76, 192-213`, `src/App.tsx:361-384` | **Phase 04** |
| **`F-15`** | Target & Admin | `windowsLight` `Confirm`/`Decline` are local-only demo strings; `WorkspacePage` splits ephemeral Runner dropdowns from persistent config, omits full `App.Config` controls, and lacks task delete/edit | `src/trgpages/windowsLight.tsx:85-90`, `src/entryPages/WorkspacePage.tsx:259-458, 635-687` | **Phase 05** |
| **`F-16`** | Routing & Timers | No `window.history.pushState`/`popstate` sync on view/chat change; boot config flash & unsynced `entryPopup.targetPageId`; uncoordinated dual timers (`ChatsEntryPopup` vs `autoTrgRouting`) | `src/App.tsx:73-149, 186-221, 291-320, 665-672`, `src/entryPages/ChatsPage.tsx:96-120` | **Phase 05** |
| **`F-17`** | HTML & Static | Placeholder meta description in `index.html`; missing `Cache-Control` headers on Express `dist/` static serving | `index.html:12, 14`, `server.ts:132-137` | **Phase 06** |
| **`F-18`** | Doc Parity | Stale `server.ts` line numbers in `notes/005-*`; overstated Postgres/Neon/CORS/unused-popup claims in `README.md` and `docs/` | `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md:22, 26-27`, `README.md:17-21, 79`, `docs/coverage-and-qa-report.md:32, 41` | **Phase 06** |

---

## 2. Verbatim Source Code Proofs (`F-01` – `F-18`)

### A. Database, Persistence & Concurrency Proofs (`F-01` – `F-07`)

1. **`F-01` (`src/core/db/sqlStateStore.ts:436-446` & `src/core/apiEngine.ts:281-294`):**
```ts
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
```
2. **`F-02` (`node_modules/db0/dist/connectors/postgresql.mjs:11-18` & `neon.mjs:11-20` + `functions/api/[[path]].ts:36, 61-79`):**
```js
// postgresql.mjs:11-15 — Single pg.Client (no Pool, no reconnect)
const getClient = lazyInstance(async () => {
  const client = new (interopDefault(await importLib(CONNECTOR_NAME, "pg", lib, () => import("pg")))).Client("url" in config ? config.url : config);
  await client.connect();
  return client;
});

// neon.mjs:11-17 — WebSocket Client cached across Worker requests in neonEnginesByUrl
const getClient = lazyInstance(async () => {
  if (url) config.connectionString = url;
  const client = new (await (importLib(CONNECTOR_NAME, "@neondatabase/serverless", lib, () => import("@neondatabase/serverless")))).Client(config);
  await client.connect();
  return client;
});
```
3. **`F-03` & `F-06` (`src/core/db/sqlStateStore.ts:320-434` & `functions/api/edgeDbAdapter.ts:39`):**
```ts
// 35–45+ sequential awaits without BEGIN/COMMIT or D1 batch(), and zero DELETE statements
for (const key of APP_CONFIG_SECTION_KEYS) {
  await db.sql`INSERT INTO app_config ...`;
}
...
for (let index = 0; index < snapshot.tasks.length; index++) {
  await db.sql`INSERT INTO workspace_tasks ...`;
}
```
4. **`F-04`, `F-05` & `F-07` (`src/core/apiEngine.ts:325-340`):**
```ts
if (method === 'GET' && pathname === '/api/health') {
  return jsonResponse({
    ok: true,
    service: 'messenger-clone-api',
    runtime: options.runtimeLabel ?? 'web-standard',
    storageMode: resolvedStorageMode,
    timestamp: new Date().toISOString(),
  });
}

await syncFromPersistence(); // Runs 6 SELECT * queries on every request before reading/mutating shared closure vars
```

### B. Security, Server & Reload Mutation Proofs (`F-08` – `F-10`)

5. **`F-08` & `F-09` (`src/core/apiEngine.ts:303-313, 341-356` & `server.ts:47-54, 102-108, 143-148`):**
```ts
// apiEngine.ts:303-313 — OPTIONS missing Access-Control-Allow-Origin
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

// server.ts:143-148 — Unawaited disposePersistence & no SIGINT/SIGTERM handlers
httpServer.on('close', () => {
  const dispose = app.locals.disposePersistence as
    | (() => Promise<void>)
    | undefined;
  void dispose?.();
});
```
6. **`F-10` (`src/App.Config.ts:191-196`, `src/App.tsx:258-262`, `src/core/apiClient.ts:14`):**
```ts
// App.Config.ts:194 — randomizeOnReload: true triggers POST /api/chats/profiles on every page load
const profileRes = await applyChatProfiles({
  mode: reloadMode,
  scope: reloadScope,
  seed: reloadSeed,
});
```

### C. UI Controls, Instagram Parity, Popups, Support & Routing Proofs (`F-11` – `F-16`)

7. **`F-11` (`ChatArea.tsx:135-166`, `TopNav.tsx:112-119`, `ChatSidebar.tsx:57-59`, `ChatComposer.tsx:36-114`):**
```tsx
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
8. **`F-12`, `F-13` & `F-14` (`SupportPage.tsx:71-75`, `App.tsx:369-384`, `InstagramEntryPage/ui/Avatar.tsx:5-12`):**
```tsx
// SupportPage.tsx:71-75 — details state cleared without ever sending to onSubmitTicket
const ticketTitle = `[Support: ${targetRouteMeta.category}] ${trimmed}`;
onSubmitTicket(ticketTitle, activeChat?.id);
setSubmittedTitle(ticketTitle);
setSubject('');
setDetails('');
```
9. **`F-15` & `F-16` (`windowsLight.tsx:85-90`, `App.tsx:188-221, 291-320, 665-672`):**
```tsx
// App.tsx:665-672 — Timed entry popup bypasses entryPopup state sync & never pushes URL history
onAcceptTimedEntryPopup={() => {
  hasAutoRoutedRef.current = true;
  dispatch({
    type: 'SET_TRG_PAGE',
    trgPageId: appConfig.routing.activeTrgPageId,
  });
  dispatch({ type: 'SET_VIEW', view: 'support' });
}}
```

### D. HTML Meta, Static Serving & Documentation Parity Proofs (`F-17` – `F-18`)

10. **`F-17` & `F-18` (`index.html:12,14`, `server.ts:132-137`, `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md:22`):**
```html
<meta name="description" content="Messenger UI clone imported from HTML template." />
```

---

## 3. Exact Per-Phase Scope Locks (`Phase 01` – `Phase 06`)

| Phase | Findings Solved | Strictly Allowed Files To Touch | Strictly Forbidden To Touch |
| :-: | :--- | :--- | :--- |
| **Phase 01** | `F-01`, `F-03`, `F-04`, `F-06`, `F-07` | `src/core/db/schema.ts`, `src/core/db/sqlStateStore.ts`, `src/core/db/sqlStateStore.test.ts`, `functions/api/edgeDbAdapter.ts`, `functions/api/kvStateStore.ts`, `src/core/apiEngine.ts`, `server.test.ts`, `functions/api/cloudflareApi.test.ts` + phase logs | All React UI/pages (`src/App.tsx`, `src/entryPages/*`, `src/trgpages/*`, `src/components/*`), `server.ts`, `package.json` |
| **Phase 02** | `F-02`, `F-05` | `src/core/db/nodeDbAdapter.ts`, `src/core/db/sqlStateStore.ts`, `functions/api/edgeDbAdapter.ts`, `functions/api/[[path]].ts`, `src/core/apiEngine.ts`, `src/core/db/sqlStateStore.test.ts`, `server.test.ts`, `functions/api/cloudflareApi.test.ts` + phase logs | All React UI/pages (`src/App.tsx`, `src/entryPages/*`, `src/trgpages/*`, `src/components/*`), `package.json` |
| **Phase 03** | `F-08`, `F-09`, `F-10` | `src/core/apiEngine.ts`, `server.ts`, `functions/api/[[path]].ts`, `src/core/apiClient.ts`, `src/App.Config.ts`, `src/App.tsx`, `.env.example`, `wrangler.toml`, `src/App.Config.test.ts`, `server.test.ts`, `functions/api/cloudflareApi.test.ts` + phase logs | Page-isolated UI kits (`src/components/**`), `src/trgpages/*`, `src/core/db/*`, `package.json` |
| **Phase 04** | `F-11`, `F-12`, `F-13`, `F-14` | `src/core/config.ts`, `src/core/workspaceStore.ts`, `src/core/apiEngine.ts`, `src/core/apiClient.ts`, `src/core/db/{schema,sqlStateStore}.ts`, `src/App.tsx`, `src/entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}.tsx`, `src/trgpages/SupportPage.tsx`, `src/components/entryPages/ChatsPage/{layout/TopNav,sections/{ChatSidebar,ChatArea,ChatInfoPanel,ChatComposer}}.tsx`, `src/components/entryPages/InstagramEntryPage/{entryPopup,ui/Avatar}.tsx`, `src/components/entryPages/WorkspacePage/entryPopup.tsx`, `src/components/trgpages/SupportPage/trgPopup.tsx`, `src/core/workspaceStore.test.ts`, `server.test.ts` + phase logs | `server.ts`, `functions/api/*`, `src/trgpages/windowsLight.tsx`, `src/App.Config.ts`, `package.json` |
| **Phase 05** | `F-15`, `F-16` | `src/core/apiEngine.ts`, `src/core/apiClient.ts`, `src/core/workspaceStore.ts`, `src/App.tsx`, `src/entryPages/{ChatsPage,WorkspacePage}.tsx`, `src/trgpages/windowsLight.tsx`, `src/core/workspaceStore.test.ts`, `server.test.ts` + phase logs | `server.ts`, `functions/api/*`, `src/entryPages/InstagramEntryPage.tsx`, `src/trgpages/SupportPage.tsx`, `package.json` |
| **Phase 06** | `F-17`, `F-18` | `index.html`, `server.ts`, `server.test.ts`, `README.md`, `AGENTS.md`, `docs/**`, `project/**`, `notes/**` | All `src/**` files, `functions/**`, `package.json`, `wrangler.toml` |
