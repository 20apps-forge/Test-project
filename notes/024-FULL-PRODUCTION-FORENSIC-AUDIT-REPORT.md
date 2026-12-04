# `notes/024-FULL-PRODUCTION-FORENSIC-AUDIT-REPORT.md` — Full-Project Source-Code Forensic Audit Report

**Audit Date:** `2026-12-04`  
**Audited Baseline:** `Baseline 34` (`notes/BASELINE/34_FULL_FORENSIC_VERIFIED_BASELINE_FREEZE.md`, commit `c631be0` / `5fecde7`)  
**Audit Scope:** Full-repository live source-code verification (`src/**`, `admin/**`, `functions/**`, `server.ts`, `package.json`, `docs/**`, `project/**`, `notes/**`) — **Report Only (Zero Implementation Plan)**

---

## 1. Executive Summary

| Category | Verified Count | Notes |
| :--- | :---: | :--- |
| **Verified Working Production Features** | `11` | Public read-only SPA, dual Node/Cloudflare Workers API, multi-DB (`db0` SQLite/PG/Neon/D1) + KV + memory fallback, Admin V2 React + Tailwind v4 + Cloudflare Pages build, ETag caching, auth & rate-limiting |
| **Demo-Only / Dead / Unused UI Code** | `3` | TopNav demo tabs (`Video`, `Friends`, `Marketplace`, `Gaming`), `windowsLight` local-only `allow`/`deny` feedback, unused `ChatComposer.tsx` + orphaned `WorkspacePage` asset dirs |
| **Verified Bugs, Gaps & Doc Mismatches** | **`8`** | `2 High` (`configHistory` SQL loss, missing Admin UI for chat profiles), `4 Medium` (missing Admin task/chat fields, stale `jsonDraft` textarea, root `lint`/`test` skipping `admin/` build, doc/changelog mismatches), `2 Low` (dead `ChatComposer.tsx`/assets, demo-only public controls) |

---

## 2. Verified Working Production Features (Source-Verified)

1. **Pure Read-Only Public App (`src/App.tsx`, `src/core/apiClient.ts`, `src/core/workspaceStore.ts`)**: Hydrates `GlobalAppConfig`, `chats`, and `threadsByChatId` via `GET /api/config` and `GET /api/chats`; zero write actions or admin CTAs exposed on public routes.
2. **Entry & Target Page Runners (`src/pages/entry/{ChatsPage,InstagramEntryPage}/Page.tsx`, `src/pages/trg/{SupportPage,windowsLight}/Page.tsx`, `src/generated/pages.manifest.gen.ts`)**: All `2` entry pages and `2` target page components (`4` target routes) load dynamically via manifest & `App.Config.ts`.
3. **Unified Web Standard API Engine (`src/core/apiEngine.ts`)**: Single `createApiEngine()` implementation shared between Node.js (`server.ts`) and Cloudflare Pages Functions (`functions/api/[[path]].ts`), supporting `100 KB` payload cap, strict JSON/media-type checks, `ETag` + `304` on `GET /api/config`, constant-time `API_AUTH_TOKEN` verification, and sliding-window rate limiting (`429 RATE_LIMITED`).
4. **Strict Public-Write Isolation (`src/core/apiEngine.ts:1030-1039, 1161-1170, 877-883`)**: Public write endpoints (`/api/config` `PATCH`, `/api/chats/profiles`, `/api/chats/:id/{messages,read,mute}`, `/api/workspace/tasks*`) return `403 ADMIN_ONLY`.
5. **Multi-DB Persistence (`src/core/db/schema.ts`, `src/core/db/sqlStateStore.ts`, `functions/api/kvStateStore.ts`)**: Dialect-portable `db0` SQL persistence (`node:sqlite`, `pg`, `@neondatabase/serverless`, Cloudflare `D1`) with atomic D1 batching, Cloudflare KV fallback (`APP_STATE_KV`), and zero-config in-memory fallback.
6. **Standalone Admin Control Center V2 (`admin/src/**`, `admin/package.json`, `admin/vite.config.ts`, `admin/wrangler.toml`, `admin/public/_headers`)**: React 19 + Vite 8 + Tailwind CSS v4 SPA with Bearer token auth gate, Overview telemetry, Schema-driven Config editors, Live Split Preview (`1440px` / `390px`), Config History & 1-click Rollback UI, Live Chats/Messages/Tasks manager, and raw JSON Inspector, deployable standalone to Cloudflare Pages.

---

## 3. Forensic Bugs, Gaps & Mismatches (Exact File, Line & Code Proofs)

### `AUDIT-01` [HIGH] — `configHistory` Is Not Persisted in SQL (`schema.ts` & `sqlStateStore.ts`)
- **Files:** `src/core/apiEngine.ts` (`L431, L490-507`), `src/core/db/schema.ts` (`L22-78`), `src/core/db/sqlStateStore.ts` (`L172-207`)
- **Impact:** `apiEngine.ts` maintains up to `10` `ConfigHistoryEntry` snapshots in `ApiEngineStateSnapshot`, and `kvStateStore.ts` serializes the full snapshot. However, `schema.ts` only creates `6` tables (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`) with **no `config_history` table**, and `sqlStateStore.ts` never reads or writes `snapshot.configHistory`. On Node (`SQLite`/`PostgreSQL`/`Neon`) and Cloudflare `D1`, all rollback history is lost on every restart or cold Worker isolate.
- **Code Proof (`src/core/db/schema.ts:22-78` & `src/core/db/sqlStateStore.ts:175-189`):**
```ts
// src/core/db/schema.ts — only 6 tables exist; no config_history table
export const SCHEMA_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS app_config (...)`,
  `CREATE TABLE IF NOT EXISTS page_configs (...)`,
  `CREATE TABLE IF NOT EXISTS chats (...)`,
  `CREATE TABLE IF NOT EXISTS chat_messages (...)`,
  `CREATE TABLE IF NOT EXISTS workspace_tasks (...)`,
  `CREATE TABLE IF NOT EXISTS profile_state (...)`,
] as const;

// src/core/db/sqlStateStore.ts:175-189 — load() never queries config_history
const [
  appConfigRes,
  pageConfigsRes,
  chatsRes,
  messagesRes,
  tasksRes,
  profileRes,
] = await Promise.all([ ... ]);
```

---

### `AUDIT-02` [HIGH] — Missing Admin UI & API Wrapper for `POST /api/admin/chats/profiles`
- **Files:** `src/core/apiEngine.ts` (`L885-1007`), `admin/src/api.ts` (`L1-305`), `admin/src/components/LiveDataSection.tsx` (`L1-298`)
- **Impact:** `apiEngine.ts` implements `POST /api/admin/chats/profiles` (`mode: 'default' | 'auto' | 'builtin'`, `scope: 'direct' | 'all'`, `seed?: number`), and `WorkspacePage` was removed from `src/`. However, the new `admin/` Control Center V2 has zero API wrapper or UI controls to switch, shuffle, or reset USA Girls chat profiles.
- **Code Proof (`src/core/apiEngine.ts:885-901`):**
```ts
if (method === 'POST' && pathname === '/api/admin/chats/profiles') {
  const bodyRes = await readJsonBody(request, corsOrigin);
  if (!bodyRes.ok) return bodyRes.response;
  const body = bodyRes.value;
  const rawMode = body.mode;
  ...
  const mode = rawMode as ProfileMode;
```
*(In `admin/src/api.ts` and `admin/src/components/LiveDataSection.tsx`, no function or button calls `/api/admin/chats/profiles`.)*

---

### `AUDIT-03` [MEDIUM] — Missing Admin UI Fields for Tasks (`details`, `linkedChatId`, `title`, `priority`) & Chats (`hasBlueDot`)
- **Files:** `src/core/apiEngine.ts` (`L819, L1191-1231, L1300-1305`), `admin/src/api.ts` (`L217, L261-282`), `admin/src/components/LiveDataSection.tsx` (`L10-18, L85-120, L228-290`)
- **Impact:** Backend accepts `details` & `linkedChatId` on `POST /api/admin/tasks`, `title`/`priority`/`details` on `PATCH /api/admin/tasks/:id`, and `hasBlueDot` on `PATCH /api/admin/chats/:id`. `admin/` only sends `{ title }` on task creation, `{ status }` on task patch, and omits `hasBlueDot` on chats.
- **Code Proof (`admin/src/api.ts:217, 261-282`):**
```ts
// admin/src/api.ts:217 — hasBlueDot omitted
patch: { name?: string; isUnread?: boolean; isMuted?: boolean }

// admin/src/api.ts:261-275 — details & linkedChatId omitted
export function createAdminTask(
  apiBaseUrl: string,
  authToken: string,
  title: string
): Promise<{ task: AdminTask }> {
  return apiFetch<{ task: AdminTask }>(
    apiBaseUrl, authToken, '/api/admin/tasks',
    { method: 'POST', body: JSON.stringify({ title }) }
  );
}
```

---

### `AUDIT-04` [MEDIUM] — Stale `jsonDraft` Textarea State on Reset / Rollback (`admin/src/components/ConfigSection.tsx`)
- **Files:** `admin/src/components/ConfigSection.tsx` (`L49-52, L120-124`)
- **Impact:** `SettingControl` initializes `jsonDraft` with `useState(...)` without a `useEffect` syncing to `value`. If `Reset Defaults` or `Rollback` runs while a `ConfigSection` JSON textarea (e.g., `routing.triggerTargetMap` or `pages.*`) is mounted, the textarea keeps displaying stale pre-reset text.
- **Code Proof (`admin/src/components/ConfigSection.tsx:49-52, 121-124`):**
```tsx
const [jsonDraft, setJsonDraft] = useState(() =>
  typeof value === 'object' && value !== null ? JSON.stringify(value, null, 2) : ''
);
const [jsonErr, setJsonErr] = useState(false);
...
<textarea
  value={jsonDraft}
  onChange={(e) => setJsonDraft(e.target.value)}
```

---

### `AUDIT-05` [LOW] — Dead `ChatComposer.tsx` & Orphaned `WorkspacePage` Asset Directories
- **Files:** `src/components/entryPages/ChatsPage/sections/ChatComposer.tsx` (`L1-158`), `src/components/entryPages/ChatsPage/sections/index.ts` (`L2`), `src/globalAsset/entryPages/WorkspacePage/{audio,photos,videos}/.gitkeep`
- **Impact:** `ChatsPage/Page.tsx` no longer renders any message composer (public app is read-only), yet `ChatComposer.tsx` (containing demo `[🎤 Voice clip]`, `[📷 Photo]`, `[✨ Sticker]`, `[🎬 GIF]` handlers) remains exported in `sections/index.ts:2`, and empty `WorkspacePage` asset folders remain after `WorkspacePage` deletion.
- **Code Proof (`src/components/entryPages/ChatsPage/sections/index.ts:1-5`):**
```ts
export { ChatArea, type ChatAreaProps } from './ChatArea';
export { ChatComposer, type ChatComposerProps } from './ChatComposer';
export { ChatInfoPanel, type ChatInfoPanelProps } from './ChatInfoPanel';
```

---

### `AUDIT-06` [LOW] — Demo-Only Public UI Controls Without Backend Persistence
- **Files:** `src/components/entryPages/ChatsPage/layout/TopNav.tsx` (`L13-18, L83`), `src/pages/trg/windowsLight/Page.tsx` (`L38, L47-53`)
- **Impact:** TopNav tabs (`Video`, `Friends`, `Marketplace`, `Gaming`) are explicitly labeled `(Demo tab)` and only toggle local React `activeTopTab` state. Similarly, `MainDialogTrgPopup` `allow`/`deny` buttons on `windowsLight` only set local `actionFeedback` state with no backend persistence.
- **Code Proof (`src/components/entryPages/ChatsPage/layout/TopNav.tsx:83` & `src/pages/trg/windowsLight/Page.tsx:47-53`):**
```tsx
// TopNav.tsx:83
title={tab.id === 'home' ? 'Home' : `${tab.label} (Demo tab)`}

// windowsLight/Page.tsx:47-53
const handleDecision = (decision: 'allow' | 'deny') => {
  setActionFeedback(
    decision === 'allow'
      ? pageConfig.mainDialogPopup.allowFeedback
      : pageConfig.mainDialogPopup.denyFeedback
  );
};
```

---

### `AUDIT-07` [MEDIUM] — Root `npm run lint` & `npm test` Skip `admin/` Typecheck & Vite Build
- **Files:** `package.json` (`L19-24`)
- **Impact:** Root `npm run lint` only checks root `tsconfig.json` and `functions/tsconfig.json`, and root `npm test` only runs `scripts/adminApp.test.ts` (static file checks) without running `cd admin && npm run typecheck && npm run build`. TypeScript or Vite build breakages in `admin/src/**` can pass root CI checks undetected.
- **Code Proof (`package.json:19-24`):**
```json
"lint:app": "tsc --noEmit",
"lint:functions": "tsc -p functions/tsconfig.json --noEmit",
"lint": "npm run lint:app && npm run lint:functions",
"typecheck": "npm run lint",
"pretest": "npm run pages:sync",
"test": "tsx --test 'src/**/*.test.ts' 'server.test.ts' 'functions/**/*.test.ts' 'scripts/manageApp.test.ts' 'scripts/adminApp.test.ts'"
```

---

### `AUDIT-08` [MEDIUM] — Documentation, Changelog & Status Tracker Mismatches Against Live Code
- **Files:** `docs/api/http-and-edge-api.md` (`L3`), `docs/coverage-and-qa-report.md` (`L14, L31-32, L40`), `notes/003-PHASE-COMPLETION-LOG.md` (`L3-6`), `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md` (`L20, L31, L34`), `project/changelog/phase-and-update-logs.md` (`L1-18`)
- **Impact:**
  1. `docs/api/http-and-edge-api.md:3` states *"All 15 API route handlers"*, whereas its own catalog lists `21+` active/disabled routes.
  2. `docs/coverage-and-qa-report.md:14, 31-32, 40` still documents deleted `WorkspacePage`, `WorkspaceEntryPopup`, and `98 / 98` tests across `16` files (now `scripts/adminApp.test.ts` is also part of `npm test`).
  3. `notes/003-PHASE-COMPLETION-LOG.md:3-6` and `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md:20, 31, 34` are stuck at `Baseline 26` and describe `WorkspacePage` as active.
  4. `project/changelog/phase-and-update-logs.md:1-18` was truncated to `18` lines (`Baseline 30` + `Phase 01` only, missing `Phase 02–04` and `Baseline 33/34`).
