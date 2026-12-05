# `006` — Exact `BEFORE -> AFTER` Code Patch Specification (`PRODUCTION-HARDENING-026-UPDATE`)

- **Locked Baseline:** [`Baseline 38`](../BASELINE/38_PRE_PRODUCTION_HARDENING_026_BASELINE_FREEZE.md) (`2026-12-04`)
- **Rule:** Every patch below is referenced against exact live file paths and verified line ranges from Baseline 38. Execute strictly phase-by-phase after user approval.

---

## PHASE 01 — Edge Security, Fail-Closed Persistence & CORS Hardening

### Patch 1.1 (`AUDIT26-01`) — `functions/api/[[path]].ts:106-135`
- **BEFORE:**
```ts
const isProductionEnv =
  typeof env?.NODE_ENV === 'string' &&
  env.NODE_ENV.trim().toLowerCase() === 'production';
const parsedForceSyncOnRead = parseOptionalBool(env?.FORCE_SYNC_ON_READ);
const hasPersistentBinding = Boolean(
  env?.DB || env?.DATABASE_URL || env?.APP_STATE_KV
);
return {
  ...
  requireAdminAuth:
    engineOptions.requireAdminAuth ??
    parsedRequireAdminAuth ??
    (parsedAllowUnauthAdmin === false
      ? true
      : isProductionEnv && parsedAllowUnauthAdmin !== true
        ? true
        : undefined),
```
- **AFTER:**
```ts
const isProductionEnv =
  typeof env?.NODE_ENV === 'string' &&
  env.NODE_ENV.trim().toLowerCase() === 'production';
const parsedForceSyncOnRead = parseOptionalBool(env?.FORCE_SYNC_ON_READ);
const hasPersistentBinding = Boolean(
  env?.DB || env?.DATABASE_URL || env?.APP_STATE_KV
);
const shouldFailClosedAdmin = isProductionEnv || hasPersistentBinding;
return {
  ...
  requireAdminAuth:
    engineOptions.requireAdminAuth ??
    parsedRequireAdminAuth ??
    (parsedAllowUnauthAdmin === false
      ? true
      : shouldFailClosedAdmin && parsedAllowUnauthAdmin !== true
        ? true
        : undefined),
```

### Patch 1.2 (`AUDIT26-03`) — `functions/api/[[path]].ts:193-224`
- **BEFORE:**
```ts
    if (isValidPostgresConnectionUrl(rawDatabaseUrl)) {
      ...
        try {
          const neonFactory =
            createNeonPersistenceOverride ?? createNeonPersistence;
          neonEngine = createApiEngine({ ... });
          ...
        } catch {
          neonEngine = undefined;
        }
      }
      if (neonEngine) {
        return neonEngine.handleRequest(context.request);
      }
    }
```
- **AFTER:**
```ts
    if (isValidPostgresConnectionUrl(rawDatabaseUrl)) {
      const normalizedUrl = rawDatabaseUrl.trim();
      const cacheKey = `${normalizedUrl}|${secKey}`;
      let neonEngine = neonEnginesByUrl.get(cacheKey);
      if (!neonEngine) {
        try {
          const neonFactory =
            createNeonPersistenceOverride ?? createNeonPersistence;
          neonEngine = createApiEngine({
            runtimeLabel: 'cloudflare-pages-functions',
            storageLabel: 'postgresql',
            ...resolvedOptions,
            persistence: neonFactory(normalizedUrl),
          });
          if (neonEnginesByUrl.size >= 8) {
            const oldestKey = neonEnginesByUrl.keys().next().value;
            if (typeof oldestKey === 'string') {
              neonEnginesByUrl.delete(oldestKey);
            }
          }
          neonEnginesByUrl.set(cacheKey, neonEngine);
        } catch {
          return new Response(
            JSON.stringify({
              error: 'Failed to initialize PostgreSQL/Neon persistence backend',
              code: 'STORAGE_INIT_FAILED',
            }),
            {
              status: 503,
              headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': 'no-store',
              },
            }
          );
        }
      }
      return neonEngine.handleRequest(context.request);
    }
```

### Patch 1.3 (`AUDIT26-02`) — `src/core/db/sqlStateStore.ts:311-340`
- **BEFORE:**
```ts
      if (messageRows.length > 0) {
        const byChat: Record<number, ThreadItem[]> = {};
        for (const row of messageRows) {
          ...
        }
        if (Object.keys(byChat).length > 0) {
          snapshot.messagesByChatId = byChat;
        }
      }

      const hasSavedSnapshot = profileRows.length > 0 || chatRows.length > 0;
      if (taskRows.length > 0 || hasSavedSnapshot) {
```
- **AFTER:**
```ts
      const hasSavedSnapshot = profileRows.length > 0 || chatRows.length > 0;

      if (messageRows.length > 0 || hasSavedSnapshot) {
        const byChat: Record<number, ThreadItem[]> = {};
        for (const row of messageRows) {
          ...
        }
        snapshot.messagesByChatId = byChat;
      }

      if (taskRows.length > 0 || hasSavedSnapshot) {
```

### Patch 1.4 (`AUDIT26-04`) — `src/core/apiEngine.ts:128-148, 363-367`, `.env.example:18-19`, `wrangler.toml:19-21`
- **BEFORE (`src/core/apiEngine.ts:363-366`):**
```ts
const expectedAuthToken = options.apiAuthToken?.trim() || '';
const explicitCorsOrigin = options.corsOrigin?.trim() || '';
const corsOrigin = explicitCorsOrigin || (expectedAuthToken ? '' : '*');
```
- **AFTER (`src/core/apiEngine.ts`):**
  - Filter out wildcard `*` tokens whenever `expectedAuthToken` is non-empty:
```ts
const expectedAuthToken = options.apiAuthToken?.trim() || '';
const rawExplicitCorsOrigin = options.corsOrigin?.trim() || '';
const explicitCorsOrigin = expectedAuthToken
  ? rawExplicitCorsOrigin
      .split(',')
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0 && entry !== '*')
      .join(',')
  : rawExplicitCorsOrigin;
const corsOrigin = explicitCorsOrigin || (expectedAuthToken ? '' : '*');
```
  - Update `.env.example:19` & `wrangler.toml:20` commented defaults from `*` to explicit origin example (`https://admin.example.com`).

---

## PHASE 02 — Backend Lock Safety, Chat Time Integrity, Strict POST Validation & Clean SQL DDL

### Patch 2.1 (`AUDIT26-10`) — `src/core/apiEngine.ts:654-666`
- **BEFORE:**
```ts
if (
  (method === 'GET' || method === 'HEAD') &&
  pathname === '/api/admin/health'
) {
  let storageHealthy = true;
  if (persistence?.ping) {
    try {
      storageHealthy = await persistence.ping();
    } catch {
      storageHealthy = false;
    }
  }
```
- **AFTER:**
  - Handle `/api/admin/health` with `withMutationLock(() => persistence.ping!())` (matching `/api/health` at line `1555`) — Note: guard against deadlock if `executeBusinessRoute` itself was already called inside `withMutationLock` (handle `/api/admin/health` right after auth checks before entering `executeBusinessRoute`, OR pass an `isLocked` flag so `ping()` only acquires `withMutationLock` when not already locked!).

### Patch 2.2 (`AUDIT26-11`) — `src/core/apiEngine.ts:943-959`
- **BEFORE:**
```ts
const latestItem =
  nextItems.length > 0 ? nextItems[nextItems.length - 1] : undefined;
if (
  latestItem?.kind === 'text' &&
  typeof latestItem.text === 'string' &&
  latestItem.text.trim().length > 0
) {
  chat.lastMsg = latestItem.text;
  chat.isMissedCall = false;
} else if (latestItem?.kind === 'call') {
  chat.lastMsg = `You missed a call from ${chat.name}.`;
  chat.isMissedCall = true;
} else {
  chat.lastMsg = 'No messages';
  chat.isMissedCall = false;
}
```
- **AFTER:**
```ts
const latestItem =
  nextItems.length > 0 ? nextItems[nextItems.length - 1] : undefined;
if (
  latestItem?.kind === 'text' &&
  typeof latestItem.text === 'string' &&
  latestItem.text.trim().length > 0
) {
  chat.lastMsg = latestItem.text;
  chat.time = latestItem.time || '';
  chat.isMissedCall = false;
} else if (latestItem?.kind === 'call') {
  chat.lastMsg = `You missed a call from ${chat.name}.`;
  chat.time = latestItem.time || '';
  chat.isMissedCall = true;
} else {
  chat.lastMsg = 'No messages';
  chat.time = '';
  chat.isMissedCall = false;
}
```

### Patch 2.3 (`AUDIT26-12`) — `src/core/apiEngine.ts:985-1015, 1165-1177, 1276-1332`
- Reject `bodyRes.value.__nonObjectPayload` with `400 INVALID_JSON` (`"Request body must be a JSON object"`) and reject unexpected keys with `400 INVALID_PAYLOAD`:
  - `POST /api/admin/chats/profiles`: allowed keys `new Set(['mode', 'scope', 'seed'])`
  - `POST /api/admin/chats/:id/messages`: allowed keys `new Set(['text'])`
  - `POST /api/admin/tasks`: allowed keys `new Set(['title', 'details', 'linkedChatId'])`

### Patch 2.4 (`AUDIT26-14`) — `src/core/db/sqlStateStore.ts:149-155`
- **BEFORE:**
```ts
try {
  await db.exec('ALTER TABLE workspace_tasks ADD COLUMN details TEXT');
} catch {
  // Column already exists (either from fresh CREATE TABLE or earlier migration)
}
```
- **AFTER:**
```ts
if (dialect === 'postgresql') {
  await db.exec(
    'ALTER TABLE workspace_tasks ADD COLUMN IF NOT EXISTS details TEXT'
  );
} else {
  const pragmaRes = await db.sql`PRAGMA table_info(workspace_tasks)`;
  const hasDetailsCol = Array.isArray(pragmaRes?.rows)
    ? pragmaRes.rows.some(
        (row) => (row as Record<string, unknown>).name === 'details'
      )
    : false;
  if (!hasDetailsCol) {
    await db.exec('ALTER TABLE workspace_tasks ADD COLUMN details TEXT');
  }
}
```

---

## PHASE 03 — Admin V2 Structured Forms, Safety Guards, `site.appName`, Lockfile & `/manage/` Hygiene

### Patch 3.1 (`AUDIT26-05`) — `src/App.tsx`
- Add `useEffect` applying `appConfig.site.appName` to `document.title`:
```tsx
useEffect(() => {
  const title = appConfig.site.appName?.trim();
  if (title && typeof document !== 'undefined') {
    document.title = title;
  }
}, [appConfig.site.appName]);
```

### Patch 3.2 (`AUDIT26-06`) — `admin/package-lock.json`
- Run `npm --prefix admin install --package-lock-only` and verify `npm --prefix admin audit --omit=dev` exits `0`.

### Patch 3.3 (`AUDIT26-08`) — `admin/src/components/ConfigSection.tsx:140-189` & `admin/src/App.tsx:91-95, 372-389, 413-433`
- In `ConfigSection.tsx:183`, change `basePath.length < 2` -> `basePath.length < 3` so per-page nested sections (`['pages', pageId, sectionKey]`) render as structured form cards with typed scalar controls instead of raw `<textarea>` JSON blobs.
- Add `onJsonErrorChange?: (pathStr: string, hasError: boolean) => void` on `ConfigSection` / `SettingControl`; track `invalidJsonPaths: Record<string, boolean>` in `admin/src/App.tsx` (cleared on section switch / refresh / disconnect) and block/disable **Save Changes** while any invalid JSON field exists.

### Patch 3.4 (`AUDIT26-09`) — `admin/src/api.ts:160-174`, `admin/src/App.tsx:93, 148-160, 201-235`, `admin/src/components/LiveDataSection.tsx:78-100, 388-395, 552-558`
- `admin/src/api.ts`: Change `fetchConfigHistory()` return type to `Promise<ConfigHistoryEntry[] | null>`, returning `null` on catch so `App.tsx` only calls `setConfigHistory(history)` when `history !== null` (preventing history wipe on transient network errors).
- `admin/src/App.tsx`: Add `confirmRefreshOpen` state + `ConfirmBar` when clicking **Refresh** while `dirty === true`.
- `admin/src/components/LiveDataSection.tsx`: Add `ConfirmBar` + busy state (`deletingMsgId`, `deletingTaskId`) before executing `onDeleteMessage` and `onDeleteTask`; add `tasksSyncKey` `useEffect` clearing stale `taskDrafts` when tasks refresh/delete.

### Patch 3.5 (`AUDIT26-07`) — `admin/src/components/LivePreviewPane.tsx:20-78`
- Detect cross-origin preview (`typeof window !== 'undefined' && window.location.origin !== base`) and render a compact inline banner noting that cross-origin framing requires `ADMIN_FRAME_ANCESTORS` (Express) or `frame-ancestors` in `public/_headers` (Cloudflare Pages), with a direct link to open the public app in a new tab.

### Patch 3.6 (`AUDIT26-13`) — `manage/app.js:2-9`
- **BEFORE:**
```js
const EXCLUDED_EXPORT_PREFIXES = [
  'manage/',
  'node_modules/',
  'dist/',
  '.wrangler/',
  '.git/',
  'data/',
];
```
- **AFTER:**
```js
const EXCLUDED_EXPORT_PREFIXES = [
  'manage/',
  'node_modules/',
  'dist/',
  'admin/node_modules/',
  'admin/dist/',
  '.wrangler/',
  '.git/',
  'data/',
];
```

---

## PHASE 04 — Dead Code/Asset Cleanup, Dev MIME Parity, `SupportPage` Copy & Full Docs Sync

### Patch 4.1 (`AUDIT26-15`) — Orphaned `WorkspacePage` Assets, Unused `SupportTrgPopup` & Stale Guards
- `src/globalAsset/index.ts:4-7, 58-65`: Remove `'WorkspacePage'` from `EntryAssetPageName` and `GLOBAL_ASSET_REGISTRY.entryPages`; update `src/globalAsset/globalAsset.test.ts` and remove empty `src/globalAsset/entryPages/WorkspacePage/` folders.
- Remove unmounted `src/components/trgpages/SupportPage/trgPopup.tsx` & `src/components/trgpages/SupportPage/trgPopup.test.ts` (verify zero imports in `src/components/trgpages/SupportPage/index.ts`).
- `admin/src/components/ConfigSection.tsx:14-16`: Simplify `return schema?.entryPageIds || [];` (drop dead `'workspace-control'` filter).
- `manage/app.js:105, 588-591, 605-609`: Remove empty `PROTECTED_CORE_PAGE_IDS` dead check.

### Patch 4.2 (`AUDIT26-16`) — `vite.config.ts:57-63` & `src/pages/entry/ChatsPage/Page.tsx:76-86`
- Expand `mimeTypes` in `vite.config.ts`: add `.png`, `.jpg`, `.jpeg`, `.webp`, `.ico`, `.woff`, `.woff2`, `.map`, `.txt`.
- In `src/pages/entry/ChatsPage/Page.tsx:76-86`, capture previous `iconLink.href` / `iconLink.type` and restore them in the `useEffect` cleanup function on unmount.

### Patch 4.3 (`DOC26-01`) — `src/trgCore/trgRouting.ts:42-120` & `src/pages/trg/SupportPage/page.manifest.json:10`
- Rewrite `BUILTIN_TRG_ROUTE_METADATA` topic summaries and `SupportPage` manifest description so they accurately describe the read-only public inbox, Admin V2 Control Center configuration, and read-only support desk (removing all false claims about public composers, mute toggles, public ticket forms, backend read-receipt sync, and Workspace Control). Re-run `npm run pages:sync`.

### Patch 4.4 (`DOC26-02`–`DOC26-08`) — Full Documentation Parity Sync
- Sync all 7 outdated docs files against verified live source code:
  1. `docs/api/types.md`
  2. `docs/guides/configuration.md`, `docs/guides/README.md`, `docs/guides/index.md`, `docs/guides/advanced-usage.md`
  3. `docs/architecture/overview.md`, `docs/architecture/internal-systems.md`, `docs/architecture/execution-flow.md`
  4. `docs/help/troubleshooting.md`
  5. `manage/docs/01-PAGES-ARCHITECTURE.md`, `manage/docs/05-AI-AGENT-WORKFLOW-AND-CHECKLIST.md`
