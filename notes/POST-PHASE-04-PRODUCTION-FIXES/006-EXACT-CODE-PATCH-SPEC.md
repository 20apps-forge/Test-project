# `006` — Exact Code Patch Specification (`Baseline 13`)

> Exact file paths, line references, and before/after code patches for `Phase 01`, `Phase 02`, and `Phase 03`.

---

## Phase 01 Patches (`F-01`, `F-02`, `F-03`)

### Patch `P1-01` (`F-01`): Wire `REQUIRE_AUTH_FOR_READS` & `FORCE_SYNC_ON_READ` in `server.ts`
- **File:** `server.ts` (around L40–57)
- **Before:**
```ts
  const rawRateLimit = Number(env.RATE_LIMIT_MAX_MUTATING_PER_MIN ?? '');
  const engine = createApiEngine({
    runtimeLabel: 'express-node',
    apiAuthToken: options.apiAuthToken ?? env.API_AUTH_TOKEN?.trim(),
    corsOrigin: options.corsOrigin ?? env.CORS_ALLOWED_ORIGIN?.trim(),
```
- **After:**
```ts
  const parseOptionalBool = (raw: string | undefined): boolean | undefined => {
    const normalized = raw?.trim().toLowerCase();
    if (!normalized) return undefined;
    if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
    if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
    return undefined;
  };
  const rawRateLimit = Number(env.RATE_LIMIT_MAX_MUTATING_PER_MIN ?? '');
  const engine = createApiEngine({
    runtimeLabel: 'express-node',
    apiAuthToken: options.apiAuthToken ?? env.API_AUTH_TOKEN?.trim(),
    requireAuthForReads:
      options.requireAuthForReads ?? parseOptionalBool(env.REQUIRE_AUTH_FOR_READS),
    forceSyncOnRead:
      options.forceSyncOnRead ?? parseOptionalBool(env.FORCE_SYNC_ON_READ),
    corsOrigin: options.corsOrigin ?? env.CORS_ALLOWED_ORIGIN?.trim(),
```

### Patch `P1-02` (`F-01`): Wire `REQUIRE_AUTH_FOR_READS` & `FORCE_SYNC_ON_READ` in `functions/api/[[path]].ts`
- **File:** `functions/api/[[path]].ts` (L15–23, L43–65)
- **Before:**
```ts
export interface CloudflarePagesEnv {
  DB?: D1Database;
  DATABASE_URL?: string;
  APP_STATE_KV?: KVNamespace;
  API_AUTH_TOKEN?: string;
  CORS_ALLOWED_ORIGIN?: string;
  RATE_LIMIT_MAX_MUTATING_PER_MIN?: string;
  [key: string]: unknown;
}
```
- **After:** Add `REQUIRE_AUTH_FOR_READS?: string;` and `FORCE_SYNC_ON_READ?: string;` to `CloudflarePagesEnv`, and parse both in `resolveEnvEngineOptions(env)` (defaulting `forceSyncOnRead` to `true` when `env?.DB || env?.DATABASE_URL || env?.APP_STATE_KV` is bound and `FORCE_SYNC_ON_READ` is not `'false'`).
- Also document both variables in `.env.example` and `wrangler.toml`.

### Patch `P1-03` (`F-02`): Fix Missing `INSTAGRAM_ENTRY_PAGE_ID` Import
- **File:** `src/runner/entryRouting.tsx` (L13)
- **Before:**
```ts
import { CHATS_ENTRY_PAGE_ID } from '../entryPages/ChatsPage';
```
- **After:**
```ts
import { CHATS_ENTRY_PAGE_ID } from '../entryPages/ChatsPage';
import { INSTAGRAM_ENTRY_PAGE_ID } from '../entryPages/InstagramEntryPage';
```

### Patch `P1-04` (`F-03`): Align `profiles.apiTimeoutMs` Upper Bound (`60000` ms)
- **File:** `src/App.Config.ts` (L462, L686, L690)
- **Before:**
```ts
      override.profiles.apiTimeoutMs <= 15000
```
```ts
        input.profiles.apiTimeoutMs > 15000
      ) {
        return {
          ok: false,
          error: 'profiles.apiTimeoutMs must be a number between 500 and 15000.',
        };
```
- **After:** Replace `15000` with `60000` in both `resolveGlobalAppConfig` (L462) and `validateAppConfigPatch` (L686, L690).

---

## Phase 02 Patches (`F-04`, `F-05`, `F-07`)

### Patch `P2-01` (`F-04`): Elimination of Stale `state.threadsByChatId` Closure
- **Files:** `src/core/workspaceStore.ts`, `src/App.tsx` (L427–435)
- **Spec:** Add `{ type: 'MERGE_CHAT_THREAD'; chatId: number; items: ThreadItem[] }` to `WorkspaceAction` and `workspaceReducer`, merging `[action.chatId]: action.items` onto the latest `state.threadsByChatId` inside the reducer, and dispatch `MERGE_CHAT_THREAD` in `handleSelectChat`.

### Patch `P2-02` (`F-05`): Array-Safe Config Editing & Blur/Enter Guard in `manage/app.js`
- **File:** `manage/app.js` (L261–276, L322–358)
- **Spec:** Detect `Array.isArray(v)` in `flattenConfig` (`type: 'array'`, `value: JSON.stringify(v)`), validate `Array.isArray(JSON.parse(raw))` in `applyFlatEdit`, guard `editFlatRow` with a `committed` flag + `Escape` cancel handler so `Enter` followed by `blur` never double-fires.

### Patch `P2-03` (`F-07`): DB Connector Read/Transaction Isolation
- **Files:** `src/core/db/nodeDbAdapter.ts` (L153–240, L274–340), `functions/api/edgeDbAdapter.ts` (L155–220)
- **Spec:** Keep `exec` + `prepare().run()` using `txClient` / `pendingTxQueries` inside explicit transactions, and route non-transactional `all()` / `get()` queries cleanly when no active transaction owns the connector.

---

## Phase 03 Patches (`F-06`, `F-08`, `F-09`)

### Patch `P3-01` (`F-06`): Dynamic Notifications `aria-label`
- **File:** `src/components/entryPages/ChatsPage/layout/TopNav.tsx` (L128)
- **Before:**
```tsx
          aria-label={config.notificationsLabel}
```
- **After:**
```tsx
          aria-label={
            notificationsCount > 0
              ? `Notifications, ${notificationsCount} unread`
              : config.notificationsLabel
          }
```

### Patch `P3-02` (`F-08`): Safe Clickable Shared Links in `ChatInfoPanel.tsx`
- **File:** `src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx` (L73–77)
- **Spec:** Validate `http:` / `https:` URLs with `new URL(item.text)` and render `<a href={...} target="_blank" rel="noopener noreferrer" className="truncate text-blue-600 hover:underline">{item.text}</a>`, keeping non-URL strings as `<span>`.

### Patch `P3-03` (`F-09`): `README.md` Architecture Table Parity
- **File:** `README.md` (L78–82)
- **Spec:** Add `src/pages/entry/` & `src/pages/trg/` and `manage/` rows, and clarify that `src/entryPages/` & `src/trgpages/` are compatibility re-export barrels.
