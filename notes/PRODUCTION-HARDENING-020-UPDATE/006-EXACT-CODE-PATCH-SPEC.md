# `006` — Exact Code Patch Specification (`PRODUCTION-HARDENING-020-UPDATE`)

- **Baseline Anchor:** `Baseline 25` (`notes/BASELINE/25_PRE_AUDIT_020_HARDENING_BASELINE_FREEZE.md`)
- **Rule:** Every `BEFORE` snippet below is copied verbatim from live `Baseline 25` source files with exact file paths and line numbers. Every `AFTER` snippet defines the exact target patch for each Scope-Locked phase.

---

# PHASE 01 — Backend Security, Data Integrity, D1 Scalability & Node Prod Runtime

## Patch 1.1 (`AUDIT20-01`, `AUDIT20-02`, `AUDIT20-03` caps, `AUDIT20-05`, `AUDIT20-07`, `AUDIT20-08`) — `src/core/apiEngine.ts`

### A. Constants & Safe CORS Helper (`src/core/apiEngine.ts` L91–139, L294–306)
**BEFORE (`src/core/apiEngine.ts` L91–139):**
```ts
const MAX_JSON_BODY_BYTES = 100 * 1024;
const DEFAULT_RATE_LIMIT_MAX_MUTATING_PER_MINUTE = 120;
const RATE_LIMIT_WINDOW_MS = 60_000;
...
function buildCorsHeaders(corsOrigin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': corsOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Api-Key',
  };
}
```
**BEFORE (`src/core/apiEngine.ts` L297–298):**
```ts
  const corsOrigin = options.corsOrigin?.trim() || '*';
  const expectedAuthToken = options.apiAuthToken?.trim() || '';
```
**AFTER:**
```ts
const MAX_JSON_BODY_BYTES = 100 * 1024;
const MAX_MESSAGES_PER_CHAT = 500;
const MAX_WORKSPACE_TASKS = 500;
const DEFAULT_RATE_LIMIT_MAX_MUTATING_PER_MINUTE = 120;
const RATE_LIMIT_WINDOW_MS = 60_000;
...
function buildCorsHeaders(corsOrigin: string): Record<string, string> {
  if (!corsOrigin) {
    return {};
  }
  return {
    'Access-Control-Allow-Origin': corsOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Api-Key',
  };
}
```
```ts
  const expectedAuthToken = options.apiAuthToken?.trim() || '';
  const explicitCorsOrigin = options.corsOrigin?.trim() || '';
  // When API_AUTH_TOKEN is enabled without an explicit CORS_ALLOWED_ORIGIN, default to same-origin (omit wildcard '*')
  const corsOrigin = explicitCorsOrigin || (expectedAuthToken ? '' : '*');
```

### B. Strict `415` on Missing `Content-Type` (`src/core/apiEngine.ts` L216–230)
**BEFORE:**
```ts
  const contentType = request.headers.get('content-type');
  if (
    contentType &&
    !contentType.toLowerCase().includes('application/json')
  ) {
    return {
      ok: false,
      response: errorResponse(
        415,
        'Content-Type must be application/json',
        'UNSUPPORTED_MEDIA_TYPE',
        corsOrigin
      ),
    };
  }
```
**AFTER:**
```ts
  const contentType = request.headers.get('content-type');
  if (
    !contentType ||
    !contentType.toLowerCase().includes('application/json')
  ) {
    return {
      ok: false,
      response: errorResponse(
        415,
        'Content-Type must be application/json',
        'UNSUPPORTED_MEDIA_TYPE',
        corsOrigin
      ),
    };
  }
```

### C. Fail-Closed Pre-Mutation Hydration (`src/core/apiEngine.ts` L384–430, L465–472)
**BEFORE:**
```ts
  async function syncFromPersistence(force = false): Promise<void> {
    if (!persistence) return;
    if (hasHydratedFromPersistence && !force) return;
    try {
      const snapshot = await persistence.load();
      hasHydratedFromPersistence = true;
      if (!snapshot || typeof snapshot !== 'object') return;
...
    } catch {
      // Keep current in-memory baseline resilient if initial storage read fails
    }
  }
```
```ts
  async function executeBusinessRoute(
    request: ApiIncomingRequest,
    method: string,
    pathname: string,
    isMutatingRequest: boolean
  ): Promise<Response> {
    await syncFromPersistence(isMutatingRequest || Boolean(options.forceSyncOnRead));
```
**AFTER:**
```ts
  async function syncFromPersistence(
    force = false,
    failClosed = false
  ): Promise<Response | null> {
    if (!persistence) return null;
    if (hasHydratedFromPersistence && !force) return null;
    try {
      const snapshot = await persistence.load();
      hasHydratedFromPersistence = true;
      if (!snapshot || typeof snapshot !== 'object') return null;
      ...
      return null;
    } catch {
      if (failClosed) {
        return respondError(
          503,
          'Failed to load latest state from active storage backend',
          'STORAGE_READ_FAILED'
        );
      }
      // Keep current in-memory baseline resilient on non-mutating reads if storage read fails
      return null;
    }
  }
```
```ts
  async function executeBusinessRoute(
    request: ApiIncomingRequest,
    method: string,
    pathname: string,
    isMutatingRequest: boolean
  ): Promise<Response> {
    const syncErr = await syncFromPersistence(
      isMutatingRequest || Boolean(options.forceSyncOnRead),
      isMutatingRequest
    );
    if (syncErr) return syncErr;
```

### D. Bounded Messages per Chat & Bounded Tasks + `linkedChatId` Existence Check (`src/core/apiEngine.ts` L688–704, L787–815)
**BEFORE (`src/core/apiEngine.ts` L688–704):**
```ts
        const prevChatState = { ...chat };
        existing.push(newItem);
        messagesByChatId.set(chatId, existing);

        chat.lastMsg = rawText;
        chat.time = 'Just now';
        chat.isUnread = false;
        chat.hasBlueDot = false;
        chat.isMissedCall = false;

        const persistErr = await persistState();
        if (persistErr) {
          existing.pop();
          Object.assign(chat, prevChatState);
          return persistErr;
        }
        return respondJson({ item: newItem, chat }, 201);
```
**AFTER:**
```ts
        const prevChatState = { ...chat };
        const prevItems = [...existing];
        const nextItems = [...existing, newItem];
        if (nextItems.length > MAX_MESSAGES_PER_CHAT) {
          nextItems.splice(0, nextItems.length - MAX_MESSAGES_PER_CHAT);
        }
        messagesByChatId.set(chatId, nextItems);

        chat.lastMsg = rawText;
        chat.time = 'Just now';
        chat.isUnread = false;
        chat.hasBlueDot = false;
        chat.isMissedCall = false;

        const persistErr = await persistState();
        if (persistErr) {
          messagesByChatId.set(chatId, prevItems);
          Object.assign(chat, prevChatState);
          return persistErr;
        }
        return respondJson({ item: newItem, chat }, 201);
```
**BEFORE (`src/core/apiEngine.ts` L787–815):**
```ts
        let linkedChatId: number | undefined;
        if (body.linkedChatId !== undefined && body.linkedChatId !== null) {
          const parsed = Number(body.linkedChatId);
          if (!Number.isSafeInteger(parsed) || parsed <= 0) {
            return respondError(
              400,
              'Invalid linkedChatId',
              'INVALID_LINKED_CHAT_ID'
            );
          }
          linkedChatId = parsed;
        }

        const nextId = tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1;
        const created: WorkspaceTask = {
          id: nextId,
          title,
          ...(details ? { details } : {}),
          linkedChatId,
          status: 'pending',
          priority: 'normal',
        };
        tasks.unshift(created);
        const persistErr = await persistState();
        if (persistErr) {
          tasks.shift();
          return persistErr;
        }
        return respondJson({ task: created }, 201);
```
**AFTER:**
```ts
        let linkedChatId: number | undefined;
        if (body.linkedChatId !== undefined && body.linkedChatId !== null) {
          const parsed = Number(body.linkedChatId);
          if (!Number.isSafeInteger(parsed) || parsed <= 0) {
            return respondError(
              400,
              'Invalid linkedChatId',
              'INVALID_LINKED_CHAT_ID'
            );
          }
          if (!chats.some((c) => c.id === parsed)) {
            return respondError(
              400,
              'Referenced linkedChatId does not exist',
              'INVALID_LINKED_CHAT_ID'
            );
          }
          linkedChatId = parsed;
        }

        const nextId = tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1;
        const created: WorkspaceTask = {
          id: nextId,
          title,
          ...(details ? { details } : {}),
          linkedChatId,
          status: 'pending',
          priority: 'normal',
        };
        const prevTasks = [...tasks];
        tasks.unshift(created);
        if (tasks.length > MAX_WORKSPACE_TASKS) {
          tasks.length = MAX_WORKSPACE_TASKS;
        }
        const persistErr = await persistState();
        if (persistErr) {
          tasks = prevTasks;
          return persistErr;
        }
        return respondJson({ task: created }, 201);
```

### E. Rate-Limit Before Auth Validation (`src/core/apiEngine.ts` L1039–1063)
**BEFORE:**
```ts
      const isMutatingRequest = method !== 'GET' && method !== 'HEAD';
      if (expectedAuthToken && (isMutatingRequest || options.requireAuthForReads)) {
        const provided = extractProvidedAuthToken(request);
        if (!provided || !timingSafeStringEqual(provided, expectedAuthToken)) {
          return respondError(
            401,
            isMutatingRequest
              ? 'Valid API authorization token required for mutating requests'
              : 'Valid API authorization token required',
            'UNAUTHORIZED'
          );
        }
      }
      if (isMutatingRequest) {
        if (isRateLimited(request)) {
          return respondError(
            429,
            'Too many mutating requests. Please retry in a moment.',
            'RATE_LIMITED'
          );
        }
        return await withMutationLock(() =>
          executeBusinessRoute(request, method, pathname, true)
        );
      }
```
**AFTER:**
```ts
      const isMutatingRequest = method !== 'GET' && method !== 'HEAD';
      if (isMutatingRequest) {
        if (isRateLimited(request)) {
          return respondError(
            429,
            'Too many mutating requests. Please retry in a moment.',
            'RATE_LIMITED'
          );
        }
      }
      if (expectedAuthToken && (isMutatingRequest || options.requireAuthForReads)) {
        const provided = extractProvidedAuthToken(request);
        if (!provided || !timingSafeStringEqual(provided, expectedAuthToken)) {
          if (!isMutatingRequest && isRateLimited(request)) {
            return respondError(
              429,
              'Too many unauthorized requests. Please retry in a moment.',
              'RATE_LIMITED'
            );
          }
          return respondError(
            401,
            isMutatingRequest
              ? 'Valid API authorization token required for mutating requests'
              : 'Valid API authorization token required',
            'UNAUTHORIZED'
          );
        }
      }
      if (isMutatingRequest) {
        return await withMutationLock(() =>
          executeBusinessRoute(request, method, pathname, true)
        );
      }
```

---

## Patch 1.2 (`AUDIT20-03`) — `src/core/db/sqlStateStore.ts`

**BEFORE (`src/core/db/sqlStateStore.ts` L605–614, L663–672, L709–736, L769–780):**
`writeSnapshotWithD1Batch()` appends `DELETE FROM <table> WHERE ... NOT IN (${placeholders})` binding `N` (or `1 + N`) parameters in a single query — crashing Cloudflare D1's hard 100-parameter limit when `validItemIds.length >= 100` or `validTaskIds.length > 100`.

**AFTER (Atomic parameter-free replace inside `d1.batch()`):**
Because `d1.batch(statements)` executes all statements inside a single atomic SQLite transaction on Cloudflare D1, replace the unbounded `NOT IN (...)` tail deletes with leading `DELETE` statements before the inserts inside the same batch:
- Emit `d1.prepare('DELETE FROM page_configs').bind()` before inserting `page_configs` rows (0 `NOT IN` params).
- Emit `d1.prepare('DELETE FROM chats').bind()` before inserting `chats` rows (0 `NOT IN` params).
- Emit `d1.prepare('DELETE FROM chat_messages').bind()` before inserting `chat_messages` rows (0 `NOT IN` params).
- Emit `d1.prepare('DELETE FROM workspace_tasks').bind()` before inserting `workspace_tasks` rows (0 `NOT IN` params).
Every statement in `d1.batch()` now binds at most `13` parameters (`chats` insert), remaining permanently below Cloudflare D1's 100-parameter limit regardless of message or task count while preserving 100% atomic rollback on batch failure.

---

## Patch 1.3 (`AUDIT20-04`) — `package.json`

**BEFORE (`package.json` L30–54):**
`"tsx": "^4.21.0"` is listed in `devDependencies` (L51), breaking `npm ci --omit=dev && npm start`.

**AFTER:**
Move `"tsx": "^4.21.0"` from `devDependencies` into `dependencies` (alphabetical order between `"tailwindcss"` and `"vite"`).

---

## Patch 1.4 (`AUDIT20-14`) — `server.ts`

**BEFORE (`server.ts` L92–97, L144–161):**
```ts
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
...
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (
      typeof err === 'object' &&
      err !== null &&
      'type' in err &&
      (err as { type?: string }).type === 'entity.too.large'
    ) {
      res.status(413).json({
        error: 'Request payload exceeds 100kb limit',
        code: 'PAYLOAD_TOO_LARGE',
      } satisfies ApiErrorBody);
      return;
    }
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR',
    } satisfies ApiErrorBody);
  });
```
**AFTER:**
```ts
  const resolvedAuthToken = (options.apiAuthToken ?? env.API_AUTH_TOKEN?.trim()) || '';
  const resolvedCorsOrigin =
    (options.corsOrigin ?? env.CORS_ALLOWED_ORIGIN?.trim()) ||
    (resolvedAuthToken ? '' : '*');

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
...
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    if (resolvedCorsOrigin) {
      res.setHeader('Access-Control-Allow-Origin', resolvedCorsOrigin);
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, HEAD, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Api-Key');
    }
    if (
      typeof err === 'object' &&
      err !== null &&
      'type' in err &&
      (err as { type?: string }).type === 'entity.too.large'
    ) {
      res.status(413).json({
        error: 'Request payload exceeds 100kb limit',
        code: 'PAYLOAD_TOO_LARGE',
      } satisfies ApiErrorBody);
      return;
    }
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR',
    } satisfies ApiErrorBody);
  });
```

---

# PHASE 02 — Frontend Mobile UX, Escape Isolation, Concurrency & Accessibility

## Patch 2.1 (`AUDIT20-06`) — `src/core/workspaceStore.ts` & `src/App.tsx`

**BEFORE (`src/core/workspaceStore.ts` L67, L197–210):**
```ts
  | { type: 'SELECT_CHAT'; chatId: number }
...
    case 'SELECT_CHAT':
      return {
        ...state,
        activeChatId: action.chatId,
        activeView: 'chats',
        mobileShowThread: true,
        isInChatSearchOpen: false,
        inChatSearchQuery: '',
        chats: state.chats.map((chat) =>
          chat.id === action.chatId
            ? { ...chat, isUnread: false, hasBlueDot: false }
            : chat
        ),
      };
```
**AFTER (`src/core/workspaceStore.ts`):**
```ts
  | { type: 'SELECT_CHAT'; chatId: number; preserveMobileView?: boolean }
...
    case 'SELECT_CHAT':
      return {
        ...state,
        activeChatId: action.chatId,
        activeView: 'chats',
        mobileShowThread: action.preserveMobileView
          ? state.mobileShowThread
          : true,
        isInChatSearchOpen: false,
        inChatSearchQuery: '',
        chats: action.preserveMobileView
          ? state.chats
          : state.chats.map((chat) =>
              chat.id === action.chatId
                ? { ...chat, isUnread: false, hasBlueDot: false }
                : chat
            ),
      };
```
**BEFORE (`src/App.tsx` L247–255):**
```tsx
          if (
            !urlOverrides.chat &&
            hydratedChats.some((c) => c.id === hydratedConfig.site.defaultChatId)
          ) {
            dispatch({
              type: 'SELECT_CHAT',
              chatId: hydratedConfig.site.defaultChatId,
            });
          }
```
**AFTER (`src/App.tsx`):**
```tsx
          if (
            !urlOverrides.chat &&
            hydratedChats.some((c) => c.id === hydratedConfig.site.defaultChatId)
          ) {
            dispatch({
              type: 'SELECT_CHAT',
              chatId: hydratedConfig.site.defaultChatId,
              preserveMobileView: true,
            });
          }
```

---

## Patch 2.2 (`AUDIT20-09`) — Global + 5 Page-Local Popups Escape Isolation

**BEFORE (`src/App.tsx` L349–357):**
```tsx
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        dispatch({ type: 'HANDLE_ESCAPE' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
```
**AFTER (`src/App.tsx`):**
```tsx
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === 'Escape') {
        dispatch({ type: 'HANDLE_ESCAPE' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
```
**BEFORE (all 5 popups: `ChatsPage/entryPopup.tsx` L25–31, `InstagramEntryPage/entryPopup.tsx` L22–28, `WorkspacePage/entryPopup.tsx` L22–28, `SupportPage/trgPopup.tsx` L76–82, `windowsLight/trgPopup.tsx` L109–115):**
```tsx
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose(); // or onIgnore()
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
```
**AFTER (all 5 popups — capture phase + prevent propagation):**
```tsx
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        onClose(); // or onIgnore()
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
```

---

## Patch 2.3 (`AUDIT20-10`, `AUDIT20-11`) — `src/App.tsx` & `src/pages/trg/SupportPage/Page.tsx`

- **`src/App.tsx` (`handleSelectChat` & `handleSendMessage`):**
  - Track `chatThreadSeqRef = useRef<Map<number, number>>(new Map())` and `sendingMessageRef = useRef(false)`.
  - Increment `chatThreadSeqRef` per `chatId` before `handleSelectChat` fetches AND before `handleSendMessage` appends; discard stale `MERGE_CHAT_THREAD` responses if sequence changed.
  - Guard `handleSendMessage` with `sendingMessageRef.current` in a `try/finally` block to prevent double-submit duplicates.
  - Update `handleAddTask` (or pass a helper `handleSubmitSupportTicket`) to return `{ ok: true } | { ok: false; error: string }` so `SupportPage` shows the exact server error message.
- **`src/pages/trg/SupportPage/Page.tsx` (L69–99, L204–222):**
  - Add `isSubmitting` state/ref guard in `handleSubmit` (disabling submit button while in flight).
  - Compute `const ticketPrefix = `[Support: ${targetRouteMeta.category}] `;` and `const maxSubjectLength = Math.max(1, 200 - ticketPrefix.length);`.
  - Add `maxLength={maxSubjectLength}` on subject `<input>` and `maxLength={2000}` on details `<textarea>`, validate subject length before submit, and display the exact returned `error` message when `onSubmitTicket` fails.

---

## Patch 2.4 (`AUDIT20-13`) — `TopNav` 0-Unread Accessibility Label

- **`src/components/entryPages/ChatsPage/page.config.tsx` L83 & `src/pages/entry/ChatsPage/page.manifest.json` L43:**
  - **BEFORE:** `notificationsLabel: 'Notifications, 13 unread'`
  - **AFTER:** `notificationsLabel: 'Notifications'`
  - Run `npm run pages:sync` to sync `src/generated/pages.manifest.gen.ts`.

---

## Patch 2.5 (`AUDIT20-15`) — `InstagramEntryPage` Active Filter Visibility

- Pass `activeFilter={state.activeFilter}` from `src/App.tsx` into `EntryPageRenderer` → `InstagramEntryPage`.
- In `src/pages/entry/InstagramEntryPage/Page.tsx` (below `SearchInput`, L180), when `activeFilter && activeFilter !== 'All'`, render a compact inline bar showing `Filtered: ${activeFilter}` with a one-click `Show all` button calling `onResetFilters`.

---

# PHASE 03 — Target Registry Filtering & `/manage/` Hardening

## Patch 3.1 (`AUDIT20-12`) — `src/trgCore/trgRouting.ts` & `manage/app.js`

- **`src/trgCore/trgRouting.ts` (L33–167):**
  - Keep `BUILTIN_TRG_ROUTE_METADATA` for built-in route metadata, then build `TRG_PAGE_REGISTRY` from `INSTALLED_TRG_MANIFESTS` (matching `entryRouting.tsx`'s manifest-driven pattern): only include built-in routes whose `routeId` is declared by an installed manifest in `INSTALLED_TRG_MANIFESTS`, then merge any newly installed custom manifests.
- **`manage/app.js` (L578–589):**
  - Add `const PROTECTED_CORE_PAGE_IDS = new Set(['workspace-control']);` and block deletion in `confirmDeletePage` with `showToast('error', 'Cannot delete required core page "workspace-control".')`.

## Patch 3.2 (`AUDIT20-16`) — `manage/app.js` & `src/core/pageManifest.ts`

- **`manage/app.js` (L530–545, L787–792):**
  - Inside `applyFlatEdit` (`r.type === 'array'`), check `if (hasForbiddenKeyDeep(parsed))` and reject with an error toast before assigning `r.value = parsed`.
  - Inside `exportCleanZip`, replace synchronous `URL.revokeObjectURL(url)` with `setTimeout(() => URL.revokeObjectURL(url), 1000)`.
- **`src/core/pageManifest.ts` (L173–182):**
  - Add a recursive `hasForbiddenObjectKeyDeep(value: unknown): boolean` check and reject any array containing `__proto__`, `constructor`, or `prototype` keys (returning `400 INVALID_APP_CONFIG`), and when `baseVal.length > 0` enforce primitive element type consistency (e.g., string-array elements must be non-empty trimmed strings).

---

# PHASE 04 — Developer Docs & FeatureList 100% Parity Sync

## Patch 4.1 (`AUDIT20-17` — All 9 Verified Items)
1. `docs/api/functions.md` L77: Update `deleteWorkspaceTask` return type to `{ deletedId: number; tasks: WorkspaceTask[] }`.
2. `docs/api/functions.md` L87: Update `workspaceReducer` count from `29` to `30` and add `MERGE_CHAT_THREAD`.
3. `docs/api/functions.md` L97: Update `filterChats` description to case-insensitive substring match against `chat.name` combined with `activeFilter`.
4. `docs/reference/configuration.md` L41: Update `profiles.randomizeOnReload` default from `true` to `false`.
5. `docs/reference/configuration.md` L69: Document `PG_SSL='no-verify'` opt-in alongside `'require'`/`'true'` and `'false'`/`'disable'`.
6. `docs/reference/configuration.md` L72: Document exact `FORCE_SYNC_ON_READ` defaults (`true` on Cloudflare persistent bindings `DB`/`DATABASE_URL`/`APP_STATE_KV` and Node `postgresql`/`neon`; `false` otherwise unless overridden).
7. `docs/development/testing.md` L11, L18 & `docs/development/release-process.md` L21: Update test command to include `'scripts/manageApp.test.ts'` and update live verified test count across `16` files.
8. `docs/coverage-and-qa-report.md` L27, L28, L40, L51, L61, L63: Update client SDK count (`14` HTTP functions), `WorkspaceAction` count (`30`), live test count (`16` files), and replace obsolete "No Built-In HTTP Auth" & "No In-App Browser URL History Sync" notes with accurate live implementation descriptions.
9. `docs/architecture/codebase-structure.md` L9–28: Add `src/pages/{entry,trg}/`, `src/generated/`, `scripts/sync-pages.ts`, and dev-only `manage/`, noting `src/entryPages/` and `src/trgpages/` as compatibility shims.
