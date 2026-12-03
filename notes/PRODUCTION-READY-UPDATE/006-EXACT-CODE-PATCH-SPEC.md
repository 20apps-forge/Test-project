# 006 — Exact Code Patch Specification (`Phase 01` – `Phase 06`)

**Anchored Baseline:** [`../BASELINE/09_PRE_PRODUCTION_AUDIT_BASELINE_FREEZE.md`](../BASELINE/09_PRE_PRODUCTION_AUDIT_BASELINE_FREEZE.md)  
**Roadmap Reference:** [`002-PHASE-ROADMAP.md`](./002-PHASE-ROADMAP.md)

This document specifies the **exact file paths, line ranges, TypeScript signatures, and reference code blocks** for each of the 6 phases so implementation proceeds deterministically with zero guesswork.

---

## Phase 01 — DB Error Propagation (`503`), Transactional Batching, Read-Cache, Stale-Row `DELETE` & Live `/api/health` Ping (`F-01`, `F-03`, `F-04`, `F-06`, `F-07`)

### 1.1 `/src/core/apiEngine.ts` (Lines `50–64`, `224–356`)
- Extend `ApiStatePersistence` with optional `ping?: () => Promise<boolean>`.
- Track `let hasHydratedFromPersistence = false;` so read-only `GET` requests only call `syncFromPersistence()` once per engine boot (or when `options.alwaysSyncReads` is true), while mutating routes (`POST` / `PATCH` / `DELETE`) sync before mutating and call `await persistState()` which **throws on write failure** and returns `503 STORAGE_WRITE_FAILED` instead of silently swallowing write losses (`F-01`, `F-04`).
- In `GET /api/health` and `HEAD /api/health`, probe `await persistence.ping()` when `persistence?.ping` is present (`F-07`):
```ts
export interface ApiStatePersistence {
  load: () => Promise<Partial<ApiEngineStateSnapshot> | null>;
  save: (snapshot: ApiEngineStateSnapshot) => Promise<void>;
  ping?: () => Promise<boolean>;
}
```
```ts
async function persistState(): Promise<Response | null> {
  if (!persistence) return null;
  try {
    await persistence.save({
      appConfig,
      chats,
      profileConfig,
      tasks,
      messagesByChatId: buildThreadsRecord(),
    });
    hasHydratedFromPersistence = true;
    return null;
  } catch {
    return errorResponse(
      503,
      'Failed to persist state to active storage backend',
      'STORAGE_WRITE_FAILED'
    );
  }
}
```
```ts
if ((method === 'HEAD' || method === 'GET') && pathname === '/api/health') {
  let storageHealthy = true;
  if (persistence?.ping) {
    try {
      storageHealthy = await persistence.ping();
    } catch {
      storageHealthy = false;
    }
  }
  const status = storageHealthy ? 200 : 503;
  if (method === 'HEAD') {
    return new Response(null, {
      status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }
  return jsonResponse(
    {
      ok: storageHealthy,
      service: 'messenger-clone-api',
      runtime: options.runtimeLabel ?? 'web-standard',
      storageMode: resolvedStorageMode,
      storageHealthy,
      timestamp: new Date().toISOString(),
    },
    status
  );
}
```

### 1.2 `/src/core/db/sqlStateStore.ts` (Lines `100–450`) & `/functions/api/edgeDbAdapter.ts` (Lines `15–65`)
- Add `ping(): Promise<boolean>` executing `SELECT 1 AS ok`.
- Validate `row.schema_version` (`<= APP_CONFIG_SCHEMA_VERSION`) in `load()`.
- In `writeSnapshot(snapshot)`:
  - Use a transaction wrapper (`BEGIN` ... `COMMIT` with `ROLLBACK` on error when supported by the connector, or `d1.batch(...)` when D1 `batch` is available on the underlying instance) (`F-03`).
  - Reconcile deleted rows (`DELETE FROM workspace_tasks WHERE id NOT IN (...)` or `DELETE FROM workspace_tasks` when `snapshot.tasks.length === 0`, and `DELETE FROM chat_messages WHERE chat_id = ${chatId} AND id NOT IN (...)`) (`F-06`).
  - In `save(snapshot)`: rethrow write errors after serialized queue execution so `apiEngine.ts` can return `503 STORAGE_WRITE_FAILED` instead of silently losing data (`F-01`).

### 1.3 `/functions/api/kvStateStore.ts` (Lines `27–58`)
- Add `ping(): Promise<boolean>` calling `await kv.get(key, 'text'); return true;` inside `try/catch`.
- Rethrow errors in `save(snapshot)` so failed KV writes report `503 STORAGE_WRITE_FAILED` instead of silently succeeding.

---

## Phase 02 — Multi-DB Connector Hardening (`pg.Pool` + Stateless HTTP `neon()`) & Mutation Concurrency Lock (`F-02`, `F-05`)

### 2.1 `/src/core/db/nodeDbAdapter.ts` (Lines `1–131`)
- Replace `db0/connectors/postgresql` (single `pg.Client`) with a custom `pg.Pool`-backed `db0` connector (`createPgPoolConnector`) that converts `?` placeholders to `$1..$n`, executes queries via `pool.query(...)`, supports transactions via `pool.connect()` (`BEGIN`/`COMMIT`/`ROLLBACK`), and closes cleanly via `await pool.end()` on `dispose()`:
```ts
import pg from 'pg';

export function createPgPoolConnector(
  config: pg.PoolConfig
): Connector<pg.Pool> {
  const pool = new pg.Pool({
    max: 10,
    idleTimeoutMillis: 30_000,
    ...config,
  });
  pool.on('error', () => {
    // Prevent unhandled idle client errors from crashing Node process
  });
  ...
}
```
- Replace `db0/connectors/neon` (WebSocket `new Client()`) with a stateless HTTP `neon(databaseUrl)` fetch connector (`createNeonHttpConnector`) so queries run over HTTPS fetch without sticky WebSocket state.

### 2.2 `/functions/api/edgeDbAdapter.ts` (Lines `1–92`) & `/functions/api/[[path]].ts` (Lines `59–87`)
- Replace `neonConnector` (`db0/connectors/neon`) in `edgeDbAdapter.ts` with a stateless HTTP `neon(trimmedUrl, { fullResults: true })` `db0` connector (`createNeonHttpConnector`), so every Cloudflare Worker request executes stateless HTTPS fetch calls (100% compliant with Cloudflare Workers per-request I/O rules).

### 2.3 `/src/core/apiEngine.ts` (Lines `224–296`, `335–625`)
- Add `let mutationQueue: Promise<void> = Promise.resolve();` and `withMutationLock<T>(fn: () => Promise<T>): Promise<T>` wrapping every mutating endpoint (`PATCH /api/config`, `POST /api/chats/profiles`, `POST /api/chats/:id/messages`, `PATCH /api/chats/:id/read`, `PATCH /api/chats/:id/mute`, `POST /api/workspace/tasks`, `PATCH /api/workspace/tasks/:id`, `DELETE /api/workspace/tasks/:id`) so concurrent mutations never race (`F-05`).

---

## Phase 03 — Optional API Auth Guard, Express Security/Shutdown/CORS Hardening & Reload Profile Protection (`F-08`, `F-09`, `F-10`)

### 3.1 `/src/core/apiEngine.ts` (Lines `70–195`, `296–360`)
- Add optional `apiAuthToken?: string`, `corsOrigin?: string`, and `rateLimitMaxMutatingPerMinute?: number` to `CreateApiEngineOptions`.
- Enforce:
  1. **CORS Headers (`F-09`):** Include `'Access-Control-Allow-Origin': options.corsOrigin || '*'` and `'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Api-Key'` on `OPTIONS /api/*` and all JSON responses.
  2. **Content-Type Check (`F-09`):** In `readJsonBody()`, if raw body is non-empty and `Content-Type` header is present without `application/json`, return `415 UNSUPPORTED_MEDIA_TYPE`.
  3. **Optional Auth Guard (`F-08`):** On mutating methods (`POST`, `PATCH`, `DELETE`), when `options.apiAuthToken` is non-empty, verify `Authorization: Bearer <token>` or `X-Api-Key: <token>`; otherwise return `401 UNAUTHORIZED`.
  4. **Sliding-Window Mutating Rate Limiter (`F-09`):** Limit mutating requests per client key (`CF-Connecting-IP` / `X-Forwarded-For` / `'local'`, default `120/min`) and return `429 RATE_LIMITED` when exceeded.

### 3.2 `/server.ts` (Lines `20–150`)
- Enable `app.set('trust proxy', 1)` (`F-09`).
- Add security headers middleware (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`).
- Remove unreachable `if (err instanceof SyntaxError && 'body' in err)` branch (`lines 102–108`).
- In `startServer()`, attach `SIGINT` and `SIGTERM` listeners that close `httpServer` and `await dispose?.()` before exiting.

### 3.3 `/src/App.Config.ts` (Line `194`), `/src/App.tsx` (Lines `233–273`), `/src/core/apiClient.ts` (Lines `14–30`)
- Set `PROFILE_CONFIG_DEFAULTS.randomizeOnReload = false` (or guard `hydrateFromApi()` in `src/App.tsx` so reload only calls `applyChatProfiles()` when explicitly requested or when no persisted server profile batch exists), preventing every visitor page reload from overwriting shared database chat names/avatars (`F-10`).
- Add `setApiClientTimeoutMs(timeoutMs: number)` and `setApiAuthToken(token: string | null)` in `src/core/apiClient.ts`, synced from `appConfig.profiles.apiTimeoutMs` in `src/App.tsx`.

---

## Phase 04 — Interactive UI Control Wiring, Instagram Parity, Popup Mounting & Support Ticket `details` / Error Sync (`F-11`, `F-12`, `F-13`, `F-14`)

### 4.1 Dead UI Button Wiring & Mobile `ChatInfoPanel` Drawer (`F-11`)
- `/src/components/entryPages/ChatsPage/layout/TopNav.tsx`:
  - Wrap logo `<img>` in a clickable `<button type="button" onClick={() => onSelectTopTab?.('home')}>` (`aria-label="Facebook Home"`).
  - Add `onNotificationsClick?: () => void` and `notificationBadgeCount?: number` to `TopNavProps`, wiring the `Bell` button to filter unread chats / clear the notification badge.
- `/src/components/entryPages/ChatsPage/sections/ChatSidebar.tsx`:
  - Add `onNewMessageClick?: () => void` to `ChatSidebarProps` and wire the `<Edit />` `"New message"` button to focus the composer input and open the active thread on mobile.
- `/src/components/entryPages/ChatsPage/sections/ChatArea.tsx` & `ChatInfoPanel.tsx`:
  - Add `isInfoPanelOpen?: boolean` and `onToggleInfoPanel?: () => void`.
  - Wire the chat header contact button (`lines 117–132`) and `"Conversation information"` `(i)` button (`lines 151–166`) to `onToggleInfoPanel`, while keeping `onToggleInfoSearch` on `ChatInfoPanel`'s `"Search"` button.
  - Allow `ChatInfoPanel` to render as a responsive slide-over/overlay panel on `<768px` when `isInfoPanelOpen` is toggled open, and toggleable on desktop.
  - Wire `"Start a voice call"` (`Phone`), `"Start a video call"` (`Video`), and per-message `"More options"` (`MoreHorizontal`) to real callbacks (`onStartVoiceCall`, `onStartVideoCall`, `onMessageOptionClick`).
- `/src/components/entryPages/ChatsPage/sections/ChatComposer.tsx`:
  - Wire Voice clip, Photo/Video, Sticker, GIF, and Emoji buttons to append/send quick tokens (`🎤 Voice clip`, `📷 Photo`, `😊`, `✨ Sticker`, `🎬 GIF`) via `onMessageDraftChange` / focus input.

### 4.2 `InstagramEntryPage` Parity & 3-Stage `Avatar.fallbackSrc` (`F-12`)
- `/src/components/entryPages/InstagramEntryPage/ui/Avatar.tsx`:
  - Add `fallbackSrc?: string` and 2-stage image error state (`primaryError`, `fallbackError`) matching `ChatsPage/ui/Avatar.tsx`.
- `/src/entryPages/InstagramEntryPage.tsx`:
  - Add `errorBanner?: string | null`, `onDismissError?: () => void`, `onToggleMute?: (chatId: number) => void`, `isEntryPopupOpen?: boolean`, `onCloseEntryPopup?: () => void` props, pass `fallbackSrc={chat.fallbackAvatar}` to every `<Avatar />`, wire `Phone` / `Video` / `Camera` buttons, and render `<InstagramEntryPopup />` (`F-13`).

### 4.3 Mount Unused Popups & Wire `fetchChatMessages` (`F-13`)
- Mount `InstagramEntryPopup` in `src/entryPages/InstagramEntryPage.tsx`, `WorkspaceEntryPopup` in `src/entryPages/WorkspacePage.tsx`, and `SupportTrgPopup` in `src/trgpages/SupportPage.tsx` (using clean sans-serif styling aligned with the rest of the app).
- Call `fetchChatMessages(chatId)` inside `handleSelectChat` in `src/App.tsx` to refresh the selected conversation's messages from `/api/chats/:id/messages`.

### 4.4 Persist Support Ticket `details` & Rollback Failed Optimistic Mutations (`F-14`)
- `/src/core/config.ts`, `/src/core/db/schema.ts`, `/src/core/db/sqlStateStore.ts`, `/src/core/apiEngine.ts`, `/src/core/apiClient.ts`:
  - Add optional `details?: string` to `WorkspaceTask` and `workspace_tasks` table (`details TEXT`), persisted in `POST /api/workspace/tasks`.
- `/src/trgpages/SupportPage.tsx` & `/src/App.tsx`:
  - Change `onSubmitTicket: (title: string, linkedChatId?: number, details?: string) => Promise<boolean> | boolean`.
  - In `SupportPage.tsx`, await `onSubmitTicket(ticketTitle, activeChat?.id, details.trim() || undefined)` and only show `"Ticket logged"` (`and SupportTrgPopup`) when the API call succeeds; show `errorMsg` (`role="alert"`) on failure.
  - In `App.tsx`, rollback `TOGGLE_MUTE_CHAT` and `CYCLE_TASK_STATUS` and dispatch `SET_ERROR_BANNER` if `toggleChatMute` or `cycleWorkspaceTask` returns `!res.ok`.

---

## Phase 05 — Browser URL History Sync, Unified Boot/Timers, `windowsLight` Telemetry & Complete `WorkspacePage` CRUD (`F-15`, `F-16`)

### 5.1 Task `DELETE` / `PATCH` Endpoints & `WorkspacePage` Full Controls (`F-15`)
- `/src/core/apiEngine.ts` & `/src/core/apiClient.ts`:
  - Extend `PATCH /api/workspace/tasks/:id` to accept optional `{ title, status, priority, details }` (or cycle status when body is empty), and add `DELETE /api/workspace/tasks/:id` (`deleteWorkspaceTask(taskId)`).
- `/src/entryPages/WorkspacePage.tsx`:
  - Add delete button and priority/details display on task cards.
  - Include `activeEntryPageId`, `activeTrgPageId`, `defaultView`, `allowUrlOverride`, `randomizeOnReload`, and `apiTimeoutMs` in the `"Save Runtime Config"` form so admins can persist all core routing & profile settings to the database in one click.
- `/src/trgpages/windowsLight.tsx`:
  - Add optional `onDecision?: (decision: 'allow' | 'deny') => void` prop wired from `App.tsx` so clicking `Confirm` or `Decline` records the action in workspace state in addition to showing feedback.

### 5.2 Browser URL History Sync (`pushState` / `popstate`) & Unified Timers (`F-16`)
- `/src/App.tsx` & `/src/entryPages/ChatsPage.tsx`:
  - Sync `?view=...&entry=...&trg=...&chat=...` via `window.history.replaceState` on view/entry/target/chat changes and listen to `window.addEventListener('popstate', ...)` so browser reload and Back/Forward buttons preserve the exact active page and selected conversation.
  - When `hydrateFromApi()` updates `activeTrgPageId`, also sync `entryPopup.targetPageId`.
  - Disable `ChatsEntryPopup`'s duplicate auto-timer when `appConfig.routing.autoTrgRouting` is active (or route both through unified `entryPopup` state) so the two timers never collide.

---

## Phase 06 — Root HTML Meta, Express Static Cache-Control & Full Forensic Documentation Parity Sign-Off (`F-17`, `F-18`)

### 6.1 `/index.html` (Lines `11–16`) & `/server.ts` (Lines `130–138`)
- Update `index.html` description meta tags to `"Multi-channel team messaging workspace, configurable entry/target routing, and customer support desk."`.
- In `server.ts` production static block:
```ts
app.use(
  '/assets',
  express.static(path.join(distDir, 'assets'), {
    maxAge: '365d',
    immutable: true,
  })
);
app.use(express.static(distDir, { index: false, maxAge: '1h' }));
app.get('*', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(distDir, 'index.html'));
});
```

### 6.2 Documentation & Governance Parity (`F-18`)
- Sync `/README.md`, `/AGENTS.md`, `/docs/**`, `/project/**`, and `/notes/**` (including `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md` line numbers and `notes/BASELINE/10_PRODUCTION_READY_VERIFIED_BASELINE_FREEZE.md`), and verify `0` broken links across all governed directories.
