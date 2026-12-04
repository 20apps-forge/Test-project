# Forensic Codebase Audit Report (Post-Phase 04 / Baseline 12)

> **Audit Scope:** Strict source-code-only forensic audit of [`ha4k/Test-project`](https://dev.vib.tools/ha4k/Test-project/src/branch/main) (`main` branch).
> **Evidence Standard:** Every finding, feature status, and demo classification in this report is verified directly against source files, exact line numbers, and verbatim code blocks. No markdown assumptions or unverified claims are included.
> **Note:** Per user instruction, this document contains **only the forensic audit report**. No implementation or deployment plan is included yet.

---

## Executive Summary

- **Real / Working Capabilities:** Core full-stack architecture (Express Node.js + Cloudflare Pages Functions), unified `createApiEngine`, multi-DB `db0` persistence (`node:sqlite`, PostgreSQL `pg`, Neon HTTP, Cloudflare D1 with `d1.batch`, Cloudflare KV, and memory fallback), `/api/health`, `/api/config` (`GET`/`PATCH`), `/api/chats*` (read, send, mute, read-mark, profile generation/fetch), `/api/workspace/tasks` (`GET`/`POST`/`PATCH`/`DELETE`), self-contained `src/pages/{entry,trg}/` packages with `scripts/sync-pages.ts` codegen, and dev-only `/manage/` ZIP/manifest session editor.
- **Demo-Only Controls (`5` items):** `DEMO-01` through `DEMO-05` remain intentionally simulated/static and are labeled with `(Demo)` tooltips/badges in the UI.
- **Verified Bugs, Mismatches & Production Gaps (`9` items):** `F-01` through `F-09` identified across environment security wiring, TypeScript compilation, config upper-bound validation, async React state closure, `/manage/` array handling, ARIA label parity, DB connector transaction isolation, non-interactive shared links, and `README.md` architecture table drift.

---

## 1. Real & Working Features (Source-Verified)

| Domain | Feature | Source Proof |
| :--- | :--- | :--- |
| **Dual Runtime API** | Shared `createApiEngine` serving Express (`server.ts`) and Cloudflare Pages Functions (`functions/api/[[path]].ts`) | [`src/core/apiEngine.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/apiEngine.ts) (L1–1009), [`server.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/server.ts) (L41–57), [`functions/api/[[path]].ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/functions/api/%5B%5Bpath%5D%5D.ts) (L29–170) |
| **Multi-DB Persistence** | `db0` SQL store (`schema.ts`, `sqlStateStore.ts`) + Node adapters (`node:sqlite`, `pg.Pool`, `@neondatabase/serverless`) + Edge adapters (D1 `d1.batch`, Neon HTTP, KV) | [`src/core/db/schema.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/db/schema.ts) (L1–78), [`src/core/db/sqlStateStore.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/db/sqlStateStore.ts) (L1–830), [`src/core/db/nodeDbAdapter.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/db/nodeDbAdapter.ts) (L1–492), [`functions/api/edgeDbAdapter.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/functions/api/edgeDbAdapter.ts) (L1–256), [`functions/api/kvStateStore.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/functions/api/kvStateStore.ts) (L1–63) |
| **Runtime Config API** | `GET /api/config` & `PATCH /api/config` with `validateAppConfigPatch` + `resolveGlobalAppConfig` | [`src/App.Config.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/App.Config.ts) (L456–686), [`src/core/apiEngine.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/apiEngine.ts) |
| **Chat & Thread APIs** | List chats, fetch/send messages, mark read, toggle mute, regenerate/fetch USA Girls profiles (`randomuser.me` + deterministic 10,000-name generator + 12 local avatars) | [`src/core/apiClient.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/apiClient.ts) (L1–272), [`src/data/profileGenerator.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/data/profileGenerator.ts) (L1–326) |
| **Workspace Tasks CRUD** | Real `GET`/`POST`/`PATCH`/`DELETE /api/workspace/tasks` backed by `workspaceStore.ts` & DB state | [`src/core/workspaceStore.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/workspaceStore.ts) (L1–357), [`src/pages/entry/WorkspacePage/Page.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/pages/entry/WorkspacePage/Page.tsx) (L1–958) |
| **Page Package Codegen** | Self-contained `src/pages/{entry,trg}/<Page>/` packages compiled by `scripts/sync-pages.ts` into `pages.manifest.gen.ts` & `pages.ui.gen.ts` | [`scripts/sync-pages.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/scripts/sync-pages.ts) (L1–185), [`src/generated/pages.manifest.gen.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/generated/pages.manifest.gen.ts) (L1–299), [`src/generated/pages.ui.gen.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/generated/pages.ui.gen.ts) (L1–20) |
| **Dev Page Manager (`/manage/`)** | Dev-only page manifest inspector, ZIP import/export (`zip.js`), and config editor | [`manage/index.html`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/index.html) (L1–183), [`manage/app.js`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/app.js) (L1–552), [`manage/zip.js`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/zip.js) (L1–153) |

---

## 2. Demo-Only Features & Simulated Controls (`DEMO-01`–`DEMO-05`)

All five simulated controls below are explicitly labeled as `(Demo)` in the UI and do not execute real WebRTC, binary uploads, or live multi-module feeds:

1. **`DEMO-01` — Voice & Video Call Buttons:**
   - [`src/components/entryPages/ChatsPage/sections/ChatArea.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/components/entryPages/ChatsPage/sections/ChatArea.tsx) (L144, L154) and [`src/pages/entry/InstagramEntryPage/Page.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/pages/entry/InstagramEntryPage/Page.tsx) (L320, L329) trigger simulated call log messages rather than WebRTC media streams.
2. **`DEMO-02` — Composer Media / Sticker / GIF / Emoji Placeholders:**
   - [`src/components/entryPages/ChatsPage/sections/ChatComposer.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/components/entryPages/ChatsPage/sections/ChatComposer.tsx) (L50, L67, L84, L100, L123) and [`src/pages/entry/InstagramEntryPage/Page.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/pages/entry/InstagramEntryPage/Page.tsx) (L413) insert text placeholders instead of binary file uploads.
3. **`DEMO-03` — `TopNav` Center Navigation Tabs:**
   - [`src/components/entryPages/ChatsPage/layout/TopNav.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/components/entryPages/ChatsPage/layout/TopNav.tsx) (L85) switches active visual tab state only (`Video`, `Friends`, `Marketplace`, `Gaming`).
4. **`DEMO-04` — `WindowsLightPage` Mockup Target View:**
   - [`src/pages/trg/windowsLight/Page.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/pages/trg/windowsLight/Page.tsx) (L1–134) & [`src/generated/pages.manifest.gen.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/generated/pages.manifest.gen.ts) (L242–278) render a static Lorem-Ipsum mockup view paired with real workspace decision logging.
5. **`DEMO-05` — `SupportPage` Static Help Topic Cards:**
   - [`src/trgCore/trgRouting.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/trgCore/trgRouting.ts) (L42–119) & [`src/pages/trg/SupportPage/Page.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/pages/trg/SupportPage/Page.tsx) (L174–189) display static overview cards alongside the live `/api/workspace/tasks` ticket submission form.

---

## 3. `README.md` vs Source Code Parity Check

| `README.md` Claim | Actual Source Code State | Status |
| :--- | :--- | :--- |
| Security flags (`requireAuthForReads`, `forceSyncOnRead`) documented as active (`README.md` L23) | Supported in `apiEngine.ts` (L71–72, L448, L977), but **never wired** from `env` in `server.ts` or `functions/api/[[path]].ts` | **Mismatch (`F-01`)** |
| Architecture table (`README.md` L78–82) lists `src/entryPages/` & `src/trgpages/` as holding the views | Actual views live in `src/pages/entry/` & `src/pages/trg/`; `src/entryPages/` & `src/trgpages/` are compatibility barrels, and `src/pages/` & `manage/` are missing from the table | **Drift (`F-09`)** |
| Multi-DB `db0` (`SQLite`, `PostgreSQL`, `Neon`, `D1`, `KV`, `memory`) & `/manage/` tool | Verified present and functional in `src/core/db/`, `functions/api/`, and `manage/` | **Matched** |

---

## 4. Verified Bugs, Mismatches & Production Gaps (`F-01`–`F-09`)

### `F-01` (Critical): Unwired `REQUIRE_AUTH_FOR_READS` & `FORCE_SYNC_ON_READ` Environment Flags
- **Files:** [`src/core/apiEngine.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/apiEngine.ts) (L71–72), [`server.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/server.ts) (L41–57), [`functions/api/[[path]].ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/functions/api/%5B%5Bpath%5D%5D.ts) (L15–23, L43–65), [`.env.example`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/.env.example), [`wrangler.toml`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/wrangler.toml)
- **Proof (`server.ts` L41–57):**
```ts
  const engine = createApiEngine({
    runtimeLabel: 'express-node',
    apiAuthToken: options.apiAuthToken ?? env.API_AUTH_TOKEN?.trim(),
    corsOrigin: options.corsOrigin ?? env.CORS_ALLOWED_ORIGIN?.trim(),
    rateLimitMaxMutatingPerMinute:
      options.rateLimitMaxMutatingPerMinute ??
      (Number.isFinite(rawRateLimit) && rawRateLimit > 0
        ? Math.trunc(rawRateLimit)
        : undefined),
    ...(resolvedDb
      ? {
          storageLabel: resolvedDb.storageLabel,
          persistence: resolvedDb.persistence,
        }
      : {}),
    ...options,
  });
```
- **Proof (`functions/api/[[path]].ts` L15–23 & L47–64):**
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
```ts
    return {
      ...engineOptions,
      apiAuthToken:
        engineOptions.apiAuthToken ??
        (typeof env?.API_AUTH_TOKEN === 'string'
          ? env.API_AUTH_TOKEN.trim()
          : undefined),
      corsOrigin:
        engineOptions.corsOrigin ??
        (typeof env?.CORS_ALLOWED_ORIGIN === 'string'
          ? env.CORS_ALLOWED_ORIGIN.trim()
          : undefined),
      rateLimitMaxMutatingPerMinute:
        engineOptions.rateLimitMaxMutatingPerMinute ??
        (Number.isFinite(rawLimit) && rawLimit > 0
          ? Math.trunc(rawLimit)
          : undefined),
    };
```
- **Impact:** `requireAuthForReads` and `forceSyncOnRead` in `createApiEngine` can never be enabled via environment variables in Express or Cloudflare Pages Functions, and stateless Cloudflare Workers do not default `forceSyncOnRead: true` across isolates.

---

### `F-02` (Critical): Missing `INSTAGRAM_ENTRY_PAGE_ID` Import (TypeScript Compile Error)
- **File:** [`src/runner/entryRouting.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/runner/entryRouting.tsx) (L13, L87–90)
- **Proof (`src/runner/entryRouting.tsx` L13 & L87–90):**
```ts
import { CHATS_ENTRY_PAGE_ID } from '../entryPages/ChatsPage';
```
```ts
  pagesConfig?: Pick<
    AppPagesConfig,
    typeof CHATS_ENTRY_PAGE_ID | typeof INSTAGRAM_ENTRY_PAGE_ID
  >;
```
- **Impact:** `INSTAGRAM_ENTRY_PAGE_ID` is referenced in `EntryPageRendererProps['pagesConfig']` without being imported, breaking strict TypeScript typechecking (`tsc --noEmit`).

---

### `F-03` (High): `apiTimeoutMs` Upper-Bound Validation Mismatch (`60000` vs `15000` ms)
- **Files:** [`src/pages/entry/WorkspacePage/Page.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/pages/entry/WorkspacePage/Page.tsx) (L225–235), [`src/core/apiClient.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/apiClient.ts) (L28), [`src/App.Config.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/App.Config.ts) (L458–465, L686)
- **Proof (`WorkspacePage/Page.tsx` L225–235):**
```ts
    if (
      !apiTimeoutDraft.trim() ||
      !Number.isFinite(parsedApiTimeout) ||
      parsedApiTimeout < 500 ||
      parsedApiTimeout > 60000
    ) {
      setConfigError(
        'API timeout must be a number between 500 and 60000 ms.'
      );
      return;
    }
```
- **Proof (`src/App.Config.ts` L458–465):**
```ts
    if (
      typeof override.profiles.apiTimeoutMs === 'number' &&
      Number.isFinite(override.profiles.apiTimeoutMs) &&
      override.profiles.apiTimeoutMs >= 500 &&
      override.profiles.apiTimeoutMs <= 15000
    ) {
      safeBase.profiles.apiTimeoutMs = Math.trunc(override.profiles.apiTimeoutMs);
    }
```
- **Impact:** Saving any timeout between `15001` and `60000` ms in `WorkspacePage` passes client validation, then fails server-side `validateAppConfigPatch` with `400 INVALID_APP_CONFIG`.

---

### `F-04` (Medium-High): Stale Closure Overwrite in `handleSelectChat`
- **File:** [`src/App.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/App.tsx) (L418–436)
- **Proof (`src/App.tsx` L418–436):**
```ts
  const handleSelectChat = async (chatId: number) => {
    dispatch({ type: 'SELECT_CHAT', chatId });
    const [readRes, messagesRes] = await Promise.all([
      markChatRead(chatId),
      fetchChatMessages(chatId),
    ]);
    if (readRes.ok) {
      dispatch({ type: 'UPDATE_CHAT', chat: readRes.data.chat });
    }
    if (messagesRes.ok) {
      dispatch({
        type: 'SET_THREADS',
        threadsByChatId: {
          ...state.threadsByChatId,
          [chatId]: messagesRes.data.items,
        },
      });
    }
  };
```
- **Impact:** `state.threadsByChatId` is captured before `await Promise.all(...)`. Rapidly switching chats or receiving concurrent `APPEND_THREAD_ITEM` dispatches causes `SET_THREADS` to overwrite newer thread entries with a stale closure snapshot.

---

### `F-05` (Medium-High): Array Config Corruption & Duplicate Event Risk in `/manage/` Flat Editor
- **File:** [`manage/app.js`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/app.js) (L261–276, L322–358)
- **Proof (`manage/app.js` L261–276 & L349–355):**
```js
function flattenConfig(obj, prefix = '', rows = []) {
  for (const [k, v] of Object.entries(obj)) {
    const keyPath = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      flattenConfig(v, keyPath, rows);
    } else {
      rows.push({
        key: keyPath,
        value: v,
        type: typeof v,
        locked: k === 'pageId' || k === 'id',
      });
    }
  }
  return rows;
}
```
```js
  } else {
    if (!raw.trim()) {
      showToast('error', `${r.key} must be a non-empty string`);
      return;
    }
    r.value = raw.trim();
  }
```
- **Impact:** Any array-typed config value is flattened with `type: 'object'` (`typeof []`), rendered as `String(r.value)`, and overwritten as a trimmed string upon edit. Additionally, `editFlatRow` (L328–331) attaches both `blur` and `keydown` (`Enter`) listeners without a guard against double execution or reverting invalid input on blur.

---

### `F-06` (Medium): Static `notificationsLabel` ARIA Desync in `TopNav.tsx`
- **Files:** [`src/components/entryPages/ChatsPage/layout/TopNav.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/components/entryPages/ChatsPage/layout/TopNav.tsx) (L124–131), [`src/generated/pages.manifest.gen.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/generated/pages.manifest.gen.ts) (L52)
- **Proof (`TopNav.tsx` L124–131):**
```tsx
        <IconButton
          size="lg"
          variant="neutral"
          badgeCount={notificationsCount}
          aria-label={config.notificationsLabel}
          onClick={onNotificationsClick}
        >
```
- **Impact:** Visual `badgeCount` updates dynamically (`5` unread in `CHAT_LIST`), while screen readers hear static `"Notifications, 13 unread"`.

---

### `F-07` (Medium): Connector-Scoped Transaction State Risk on Concurrent Reads
- **Files:** [`src/core/db/nodeDbAdapter.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/db/nodeDbAdapter.ts) (L153, L178–186, L274), [`functions/api/edgeDbAdapter.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/functions/api/edgeDbAdapter.ts) (L155)
- **Proof (`nodeDbAdapter.ts` L153 & L178–186):**
```ts
  let txClient: PgClientLike | null = null;
```
```ts
  const runQuery = async (
    rawSql: string,
    params: Primitive[] = []
  ): Promise<unknown[]> => {
    const normalizedSql = normalizeNodePgParams(rawSql);
    const target = txClient ?? getPool();
    const res = await target.query(normalizedSql, params);
    return Array.isArray(res?.rows) ? res.rows : [];
  };
```
- **Impact:** While `apiEngine.ts` serializes mutations via `withMutationLock`, concurrent `GET` reads (`all`/`get`) during an active mutation transaction share `txClient` on the same `pg.Pool` client instead of executing on the pool, risking `pg` single-client query queueing or mid-transaction uncommitted visibility.

---

### `F-08` (Low-Medium): Non-Interactive Shared Links in `ChatInfoPanel.tsx`
- **File:** [`src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx) (L67–80)
- **Proof (`ChatInfoPanel.tsx` L73–77):**
```tsx
              links.map((item) => (
                <span key={item.id} className="truncate text-blue-600">
                  {item.text}
                </span>
              ))
```
- **Impact:** Extracted URLs from chat threads are styled in blue (`text-blue-600`) as if clickable, but render as inert `<span>` elements rather than safe `<a href=... target="_blank" rel="noopener noreferrer">` links.

---

### `F-09` (Low): `README.md` Architecture Table Drift
- **File:** [`README.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/README.md) (L78–82)
- **Proof (`README.md` L78–82):**
```markdown
| `src/entryPages/` | Provider inbox views (`ChatsPage`, `InstagramEntryPage`) and `WorkspacePage` dashboard |
| `src/runner/` | Active view registry (`entryRouting.tsx`) and confirmation dialog (`entryPopup.tsx`) |
| `src/trgCore/` & `src/trgpages/` | Dynamic target page controller (`trgRouting.ts`, `TrgPageRenderer.tsx`) and views (`SupportPage.tsx`, `windowsLight.tsx`) |
```
- **Impact:** Omits `src/pages/{entry,trg}/` (where the actual page packages live) and `manage/` from the architecture table, misrepresenting `src/entryPages/` and `src/trgpages/` (which are compatibility re-export barrels).

---

## 5. Recommended Phase Count (Audit Recommendation Only)

Based on these `9` verified findings, fixing everything cleanly without scope bleed is best organized into **`3` Scope-Locked Phases** (to be detailed only when you approve creating the incremental plan):
1. **Phase 01 — Critical Runtime, TypeScript & Config Alignment:** `F-01` (env flags in `server.ts`, `functions/api/[[path]].ts`, `.env.example`, `wrangler.toml`), `F-02` (`INSTAGRAM_ENTRY_PAGE_ID` import), `F-03` (`apiTimeoutMs` upper bound alignment).
2. **Phase 02 — State Concurrency, DB Read Isolation & `/manage/` Hardening:** `F-04` (functional/reducer-safe `SET_THREADS` merge in `App.tsx`), `F-07` (`nodeDbAdapter.ts` / `edgeDbAdapter.ts` read isolation), `F-05` (`/manage/app.js` array-safe config editing & blur/Enter guard).
3. **Phase 03 — UI Polish, Accessibility & Docs Parity:** `F-06` (dynamic `aria-label` in `TopNav.tsx`), `F-08` (safe clickable links in `ChatInfoPanel.tsx`), `F-09` (`README.md` architecture table update).
