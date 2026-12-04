# `006` — Exact Code Patch Specification (`PRODUCTION-HARDENING-024-UPDATE`)

**Baseline:** `Baseline 35` (`7949e78`)  
**Rule:** Every patch below is strictly Scope-Locked to its Phase.

---

## Phase 01 — SQL `config_history` Persistence (`AUDIT-01`)

### Patch 01.1 — `src/core/db/schema.ts` (`L70-78`)
**BEFORE:**
```ts
  `CREATE TABLE IF NOT EXISTS profile_state (
  id INTEGER PRIMARY KEY,
  mode TEXT NOT NULL,
  scope TEXT NOT NULL,
  source_used TEXT NOT NULL,
  seed INTEGER NOT NULL,
  updated_at TEXT NOT NULL
)`,
] as const;
```

**AFTER:**
```ts
  `CREATE TABLE IF NOT EXISTS profile_state (
  id INTEGER PRIMARY KEY,
  mode TEXT NOT NULL,
  scope TEXT NOT NULL,
  source_used TEXT NOT NULL,
  seed INTEGER NOT NULL,
  updated_at TEXT NOT NULL
)`,
  `CREATE TABLE IF NOT EXISTS config_history (
  id TEXT PRIMARY KEY,
  saved_at TEXT NOT NULL,
  config_json TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
)`,
] as const;
```

### Patch 01.2 — `src/core/db/sqlStateStore.ts` (`load()`, `executeSnapshotStatements()`, `writeSnapshotWithD1Batch()`)
- In `load()` (`L175-207`):
  - Query `db.sql\`SELECT id, saved_at, config_json FROM config_history ORDER BY sort_order ASC, saved_at DESC LIMIT 10\`` alongside the existing 6 tables.
  - Include `historyRows.length === 0` in the empty-DB check.
  - Parse each `row.config_json` safely (`try/catch`) and populate `snapshot.configHistory` (up to 10 entries).
- In `executeSnapshotStatements()` and `writeSnapshotWithD1Batch()`:
  - Execute `DELETE FROM config_history` and insert `(snapshot.configHistory ?? []).slice(0, 10)` with `(id, saved_at, config_json, sort_order)`.

### Patch 01.3 — `src/core/db/sqlStateStore.test.ts`
- Add a test verifying `save({ ..., configHistory: [...] })` followed by a fresh `load()` restores `configHistory` in exact `sort_order` across SQLite.

---

## Phase 02 — Admin Control Center V2 UI Parity & `jsonDraft` Fix (`AUDIT-02`, `AUDIT-03`, `AUDIT-04`)

### Patch 02.1 — `admin/src/types.ts`
- Add `ProfileConfig` (`mode: 'default' | 'auto' | 'builtin'`, `scope: 'direct' | 'all'`, `sourceUsed?: string`, `seed?: number`, `updatedAt?: string`) and `hasBlueDot?: boolean` on `AdminChat`, plus `details?: string` and `linkedChatId?: number` on `AdminTask`.

### Patch 02.2 — `admin/src/api.ts` (`L213-292`)
**BEFORE (`L217`):**
```ts
patch: { name?: string; isUnread?: boolean; isMuted?: boolean }
```
**AFTER:**
```ts
patch: { name?: string; isUnread?: boolean; isMuted?: boolean; hasBlueDot?: boolean }
```

**BEFORE (`L261-282`):**
```ts
export function createAdminTask(
  apiBaseUrl: string,
  authToken: string,
  title: string
): Promise<{ task: AdminTask }> {
  return apiFetch<{ task: AdminTask }>(
    apiBaseUrl,
    authToken,
    '/api/admin/tasks',
    {
      method: 'POST',
      body: JSON.stringify({ title }),
    }
  );
}
```
**AFTER:**
```ts
export function createAdminTask(
  apiBaseUrl: string,
  authToken: string,
  payload: { title: string; details?: string; linkedChatId?: number }
): Promise<{ task: AdminTask }> {
  return apiFetch<{ task: AdminTask }>(
    apiBaseUrl,
    authToken,
    '/api/admin/tasks',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}
```
- Also update `patchAdminTask` `patch` type to `{ status?: AdminTask['status']; title?: string; priority?: 'normal' | 'high'; details?: string | null }`.
- Add `applyAdminChatProfiles(apiBaseUrl, authToken, payload: { mode: 'default' | 'auto' | 'builtin'; scope?: 'direct' | 'all'; seed?: number })` calling `POST /api/admin/chats/profiles`.

### Patch 02.3 — `admin/src/components/ConfigSection.tsx` (`L1, L49-53`)
**BEFORE:**
```tsx
import { useState } from 'react';
...
  const [jsonDraft, setJsonDraft] = useState(() =>
    typeof value === 'object' && value !== null ? JSON.stringify(value, null, 2) : ''
  );
  const [jsonErr, setJsonErr] = useState(false);
```
**AFTER:**
```tsx
import { useEffect, useState } from 'react';
...
  const serializedValue =
    typeof value === 'object' && value !== null ? JSON.stringify(value, null, 2) : '';
  const [jsonDraft, setJsonDraft] = useState(serializedValue);
  const [jsonErr, setJsonErr] = useState(false);

  useEffect(() => {
    setJsonDraft(serializedValue);
    setJsonErr(false);
  }, [serializedValue]);
```

### Patch 02.4 — `admin/src/components/LiveDataSection.tsx` & `admin/src/App.tsx`
- Add **USA Girls Profile Generator** bar in `LiveDataSection` (`chats` tab): `mode` (`default` / `auto` / `builtin`), `scope` (`direct` / `all`), optional `seed`, and Apply button calling `POST /api/admin/chats/profiles`.
- Add `hasBlueDot` toggle button in the Chats table.
- Expand Add Task form with optional `details` & `linkedChatId` inputs, and allow editing `title`, `priority` (`normal`/`high`), and `details` in the Tasks table.

---

## Phase 03 — Dead Code Hygiene & Root Build/Test Pipeline (`AUDIT-05`, `AUDIT-07`)

### Patch 03.1 — `src/components/entryPages/ChatsPage/sections/index.ts` (`L1-5`)
**BEFORE:**
```ts
export { ChatArea, type ChatAreaProps } from './ChatArea';
export { ChatComposer, type ChatComposerProps } from './ChatComposer';
export { ChatInfoPanel, type ChatInfoPanelProps } from './ChatInfoPanel';
```
**AFTER:**
```ts
export { ChatArea, type ChatAreaProps } from './ChatArea';
export { ChatInfoPanel, type ChatInfoPanelProps } from './ChatInfoPanel';
```
- Delete `src/components/entryPages/ChatsPage/sections/ChatComposer.tsx` and `src/globalAsset/entryPages/WorkspacePage/{audio,photos,videos}/.gitkeep`.

### Patch 03.2 — `package.json` (`L19-24`)
**BEFORE:**
```json
    "lint:app": "tsc --noEmit",
    "lint:functions": "tsc -p functions/tsconfig.json --noEmit",
    "lint": "npm run lint:app && npm run lint:functions",
```
**AFTER:**
```json
    "lint:app": "tsc --noEmit",
    "lint:functions": "tsc -p functions/tsconfig.json --noEmit",
    "lint:admin": "npm --prefix admin run typecheck",
    "build:admin": "npm --prefix admin run build",
    "lint": "npm run lint:app && npm run lint:functions && npm run lint:admin",
```

---

## Phase 04 — Documentation Sync & `Baseline 36` Freeze (`AUDIT-06`, `AUDIT-08`)
- Update `docs/api/http-and-edge-api.md:3` (remove inaccurate `"All 15"` count), `docs/coverage-and-qa-report.md` (remove deleted `WorkspacePage`/`WorkspaceEntryPopup` refs, update test file count & `admin/` verification), `notes/003-PHASE-COMPLETION-LOG.md`, `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md`, and `project/changelog/phase-and-update-logs.md`.
- Freeze `notes/BASELINE/36_POST_PRODUCTION_HARDENING_024_BASELINE_FREEZE.md`.
