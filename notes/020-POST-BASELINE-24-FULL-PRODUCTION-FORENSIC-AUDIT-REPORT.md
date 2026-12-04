# Post-Baseline 24 Full-Project Forensic Audit Report (`AUDIT20`)

- **Audit Reference:** `notes/020-POST-BASELINE-24-FULL-PRODUCTION-FORENSIC-AUDIT-REPORT.md`
- **Baseline Anchor:** `Baseline 24` (`notes/BASELINE/24_PRODUCTION_HARDENING_019_VERIFIED_BASELINE_FREEZE.md`)
- **Audit Mode:** **100% Live Source-Code Forensic Audit — REPORT ONLY** (Zero source code edits, zero implementation plan files created).
- **Evidence Standard:** Every finding, feature verification, demo-only classification, and documentation mismatch below is backed by direct live source file inspection, exact file paths, exact line numbers, and verbatim code blocks.
- **Production Dependency Audit (`npm audit --omit=dev --json`):** `0` vulnerabilities across `122` production packages (`info: 0`, `low: 0`, `moderate: 0`, `high: 0`, `critical: 0`).

---

## 1. Executive Summary & Verified Totals

| Category | Verified Count | Breakdown |
| :--- | :---: | :--- |
| **Real Working Production Features** | **18 core feature groups** | Verified end-to-end across Frontend UI, State Store, API Client, Shared API Engine, Express Server, Multi-DB (`db0`), Cloudflare Pages Functions, and `/manage/` Dev Tooling |
| **Demo-Only / Simulated UI Controls** | **6 (`DEMO-01`–`DEMO-06`)** | Honestly labeled in UI & `README.md` (no fake claims; explicitly documented with exact file/line proof) |
| **Verified Production Bugs, Security & Reliability Gaps** | **17 (`AUDIT20-01`–`AUDIT20-17`)** | **6 High**, **7 Medium**, **4 Low** (`0` Critical dependency CVEs) |
| **Markdown / Docs / FeatureList vs Source Mismatches** | **9 exact items** (grouped under `AUDIT20-17`) | Verified across `docs/api/functions.md`, `docs/reference/configuration.md`, `docs/development/testing.md`, `docs/development/release-process.md`, `docs/coverage-and-qa-report.md`, and `docs/architecture/codebase-structure.md` |

### Severity Breakdown of Verified Findings (`AUDIT20-01`–`AUDIT20-17`)

| Severity | Count | Finding IDs |
| :--- | :---: | :--- |
| **HIGH** | **6** | `AUDIT20-01`, `AUDIT20-02`, `AUDIT20-03`, `AUDIT20-04`, `AUDIT20-05`, `AUDIT20-06` |
| **MEDIUM** | **7** | `AUDIT20-07`, `AUDIT20-08`, `AUDIT20-09`, `AUDIT20-10`, `AUDIT20-11`, `AUDIT20-12`, `AUDIT20-13` |
| **LOW** | **4** | `AUDIT20-14`, `AUDIT20-15`, `AUDIT20-16`, `AUDIT20-17` |

---

## 2. Real Working Features Verification Matrix (Live Source-Verified)

Every feature listed below was audited directly from live source files and confirmed to execute real end-to-end logic (not mocked stubs):

| # | Feature Area | Live Source Proof | Verified Actual Behavior |
| :-: | :--- | :--- | :--- |
| 1 | **Runtime-Agnostic Shared API Engine** | `src/core/apiEngine.ts` (L294–1079) | Single Web Standard engine handles `GET/HEAD /api/health`, `GET/PATCH /api/config`, `GET /api/chats`, `POST /api/chats/profiles`, `GET/POST /api/chats/:id/messages`, `PATCH /api/chats/:id/read`, `PATCH /api/chats/:id/mute`, `GET/POST /api/workspace/tasks`, `PATCH/DELETE /api/workspace/tasks/:id`, `OPTIONS /api/*` across Node Express and Cloudflare Pages Functions. |
| 2 | **Dual Runtime Adapters (Express + Cloudflare Pages Functions)** | `server.ts` (L56–277), `functions/api/[[path]].ts` (L31–251) | `server.ts` bridges Express raw body + authoritative IP (`x-messenger-client-ip`) to `createApiEngine` + serves Vite (dev) or static `dist/` + SPA fallback (prod). `functions/api/[[path]].ts` binds D1 → Neon/Postgres → KV → memory with WeakMap/LRU engine caches. |
| 3 | **Multi-DB Persistence (`db0` + `node:sqlite` / `pg` / Neon / D1 / KV)** | `src/core/db/schema.ts` (L1–79), `src/core/db/sqlStateStore.ts` (L1–846), `src/core/db/nodeDbAdapter.ts` (L1–502), `functions/api/edgeDbAdapter.ts` (L1–267), `functions/api/kvStateStore.ts` (L1–64) | Normalized 5-table SQL schema (`app_state_meta`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`), transactional writes on Node/Postgres/SQLite, atomic `d1.batch()` on Cloudflare D1, KV fallback, and live `ping()` wired to `/api/health`. |
| 4 | **API Auth Token & Rate Limiting** | `src/core/apiEngine.ts` (L248–338, L1039–1059) | Constant-time `timingSafeStringEqual()` via `Authorization: Bearer` or `X-API-Key`; optional `REQUIRE_AUTH_FOR_READS`; per-IP sliding-window mutating rate limiter (`120/min` default, bounded Map eviction at `128`/`512` keys). *(See `AUDIT20-01` for check ordering bug.)* |
| 5 | **Serialized Mutation Queue & Rollback on Storage Failure** | `src/core/apiEngine.ts` (L432–463, L488–495, L698–703, L810–814, L967–974) | `withMutationLock` serializes concurrent writes; failed `persistState()` returns `503 STORAGE_WRITE_FAILED` and rolls back in-memory mutations. *(See `AUDIT20-02` for read failure gap.)* |
| 6 | **Strict `App.Config.ts` Patch Validation & Dynamic Page Configs** | `src/App.Config.ts` (L1–1012), `src/core/pageManifest.ts` (L1–415) | Rejects unknown keys, prototype-pollution keys (`__proto__`, `constructor`, `prototype`), invalid enums/URLs/ranges, and blank strings (`400 INVALID_APP_CONFIG`); merges valid partial config patches dynamically across installed `PAGE_MANIFESTS`. |
| 7 | **Real-Time Messaging, Read Receipts & Mute Persistence** | `src/App.tsx` (L458–513), `src/core/apiClient.ts` (L152–216), `src/core/apiEngine.ts` (L631–744) | Selecting a chat marks it read (`PATCH /api/chats/:id/read`) and fetches messages (`GET /api/chats/:id/messages`); sending posts to `POST /api/chats/:id/messages` (1–2000 chars); mute toggles persist via `PATCH /api/chats/:id/mute` with rollback on API failure. |
| 8 | **Full Workspace Tasks CRUD (Create, Edit, Cycle Status, Priority, Delete)** | `src/pages/entry/WorkspacePage/Page.tsx` (L1–1098), `src/core/apiClient.ts` (L218–275), `src/core/apiEngine.ts` (L746–976) | Full create/edit/status-cycle/priority/details/delete persisted via `/api/workspace/tasks` with rollback on error and atomic staged validation on `PATCH`. |
| 9 | **Support Center Ticket Submission** | `src/pages/trg/SupportPage/Page.tsx` (L69–99, L192–255) | Submits real tickets into `/api/workspace/tasks` with linked active chat ID and details, then opens `SupportTrgPopup` confirmation modal. *(See `AUDIT20-10` & `AUDIT20-11`.)* |
| 10 | **DemoDesk (`windowsLight`) Target Page & Live Decision Logging** | `src/pages/trg/windowsLight/Page.tsx` (L1–153), `src/components/trgpages/windowsLight/trgPopup.tsx`, `backgroundResolver.ts` | Supports custom `globalAsset` background override, top banner popup, centered decision dialog (`Allow`/`Deny` creates real persisted Workspace tasks), and two dismissible notice models. |
| 11 | **Hybrid USA Girls Profile Engine (`default` / `auto` / `builtin`)** | `src/data/profileGenerator.ts`, `src/core/apiEngine.ts` (L507–629), `src/pages/entry/WorkspacePage/Page.tsx` | Fetches `randomuser.me` (`auto`) with timeout + HTTPS picture validation + local avatar fallback, deterministic seeded local generator (`builtin`), or clean restore (`default`), persisted across reloads. |
| 12 | **Multi-Provider Entry Switching (`ChatsPage` ↔ `InstagramEntryPage`)** | `src/runner/entryRouting.tsx` (L1–152), `src/pages/entry/ChatsPage/Page.tsx`, `src/pages/entry/InstagramEntryPage/Page.tsx` | Dynamically renders installed entry providers with shared inbox, thread composer, mute toggle, and provider-specific entry popups. |
| 13 | **URL Routing Overrides & History Sync** | `src/App.tsx` (L103–153, L359–413) | Reads `?entry=...&trg=...&view=...&chat=...` at boot, syncs state changes via `window.history.replaceState`, and responds to browser `popstate` events. |
| 14 | **In-Chat Message Search & Sidebar Search/Filters** | `src/components/entryPages/ChatsPage/sections/{ChatSidebar,ChatArea}.tsx`, `src/data/mockChats.ts` (L234–255) | Real-time sidebar filtering (`All`, `Unread`, `Groups`, `Communities` + name query) and live in-thread message text search with match counter. |
| 15 | **Workspace Runtime Config Editor & API Auth Session Token Bar** | `src/pages/entry/WorkspacePage/Page.tsx` (L1–1098), `src/core/apiClient.ts` (L25–39) | Allows live editing of `site`, `routing`, `popup`, `profiles`, and per-page `pages[pageId]` configs via `PATCH /api/config`, plus session-scoped `API_AUTH_TOKEN` storage (`sessionStorage`) for authenticated API calls. |
| 16 | **Auto-Target Routing & Configurable Entry Popups** | `src/App.tsx` (L415–444), `src/runner/entryPopup.tsx` (L1–209) | Timer-based `autoTrgRouting` (`autoTrgRoutingDelayMs`) and trigger-aware `EntryPopup` routing (`Accept` → target page, `Ignore` → stay). |
| 17 | **JSON-Manifest Page Package Codegen (`npm run pages:sync`)** | `scripts/sync-pages.ts` (L1–192), `src/generated/pages.{manifest,ui}.gen.ts` | Scans `src/pages/{entry,trg}/*/page.manifest.json`, validates manifests/routes/folders, and regenerates typed manifest & UI registry bundles deterministically. |
| 18 | **Dev-Only `/manage/` Browser Page Manager & ZIP Exporter** | `manage/{app.js,zip.js,index.html}`, `vite.config.ts` (L75–194) | Imports folder/ZIP projects, inspects/edits unlocked manifest fields, installs/deletes page packages, regenerates codegen files in-memory, and exports clean production `.zip` archives with `manage/` excluded. Blocked in production builds. *(See `AUDIT20-12` & `AUDIT20-16`.)* |

---

## 3. Demo-Only / Simulated Controls Audit (`DEMO-01`–`DEMO-06`)

All six demo-only controls verified in live source code are transparently labeled in UI copy and `README.md`. Listed here with exact source proof for completeness:

| ID | Control / Surface | Exact Source Proof | Verified Behavior |
| :--- | :--- | :--- | :--- |
| **`DEMO-01`** | TopNav decorative tabs (`Video`, `Friends`, `Marketplace`, `Gaming`) | `src/components/entryPages/ChatsPage/layout/TopNav.tsx` L8–18, L85 | Visual navigation highlight tabs only (`title="${tab.label} (Demo tab)"`); no separate feed pages behind them. |
| **`DEMO-02`** | Voice & Video Call buttons | `src/components/entryPages/ChatsPage/sections/ChatArea.tsx` L140–159; `src/pages/entry/InstagramEntryPage/Page.tsx` L316–333 | Posts a simulated text log (`Voice call demo — ...` / `Video call demo — ...`) into `/api/chats/:id/messages`; no WebRTC media calling. |
| **`DEMO-03`** | Composer rich-media buttons (Voice clip, Photo, Sticker, GIF, Emoji) | `src/components/entryPages/ChatsPage/sections/ChatComposer.tsx` L46–107, L120–125; `src/pages/entry/InstagramEntryPage/Page.tsx` L410–418 | Inserts descriptive text placeholders into the message draft or sends a text quick-reaction; no binary file upload or microphone capture. |
| **`DEMO-04`** | DemoDesk Light (`windowsLight`) target page mockup | `src/pages/trg/windowsLight/Page.tsx` L1–153; `src/components/trgpages/windowsLight/{trgPopup.tsx,sections/NoticeModels.tsx}` | Static mockup target page for testing `trgCore` routing, background overrides, popups, and notice models. *(Note: `Allow` / `Deny` dialog actions DO log real persisted tasks via `/api/workspace/tasks`.)* |
| **`DEMO-05`** | Support Center static topic overview cards | `src/pages/trg/SupportPage/Page.tsx` L157–190; `src/trgCore/trgRouting.ts` L42–136 | Static informational cards per support route (`General Support`, `Privacy & Safety`, `Account Diagnostics`), paired with a **real** persisted ticket form below. |
| **`DEMO-06`** | Chat Info Panel `Customize chat` section | `src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx` L71–85 | Displays static `Theme accent: Classic Blue` label plus a real shortcut button opening Workspace Tasks (no live per-chat color theme picker). |

---

## 4. Verified Production Bugs, Security & Reliability Findings (`AUDIT20-01`–`AUDIT20-17`)

---

### `AUDIT20-01` [HIGH] — Auth Brute-Force Bypasses Rate Limiter

- **Files & Lines:** `src/core/apiEngine.ts` (L1039–1059)
- **Category:** Security / Rate Limiting
- **Root Cause:** In `handleRequest()`, the `expectedAuthToken` check executes and immediately returns `401 UNAUTHORIZED` **before** `isRateLimited(request)` is invoked. Any unauthenticated client guessing tokens against `POST`, `PATCH`, or `DELETE` endpoints (or `GET` endpoints when `REQUIRE_AUTH_FOR_READS=true`) never increments the per-IP rate-limit counter and can brute-force `API_AUTH_TOKEN` indefinitely without ever receiving `429 RATE_LIMITED`.
- **Verbatim Source Proof (`src/core/apiEngine.ts` L1039–1059):**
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
```
- **Production Impact:** Token-protected deployments have zero rate-limit defense against high-rate credential guessing on mutating or auth-gated routes.

---

### `AUDIT20-02` [HIGH] — Transient `persistence.load()` Failure Silently Swallowed Before Mutating Writes (Data Overwrite Risk)

- **Files & Lines:** `src/core/apiEngine.ts` (L384–430, L471)
- **Category:** Backend Data Integrity / Persistence
- **Root Cause:** Before every mutating request, `executeBusinessRoute()` calls `await syncFromPersistence(true)` (L471) so multi-instance / serverless workers load the latest persisted state before mutating and saving the full snapshot. However, `syncFromPersistence()` catches and **silently discards** any error thrown by `persistence.load()` (L427–429). If a cold Cloudflare Worker or freshly restarted Node server hits a transient DB read timeout/blip during `syncFromPersistence(true)`, it keeps the default seeded in-memory baseline (`CHAT_LIST`, `INITIAL_WORKSPACE_TASKS`, default `appConfig`), applies the single incoming mutation on top of that stale baseline, and calls `persistState()` — which (if the write succeeds) **permanently overwrites the entire production database with seeded defaults**.
- **Verbatim Source Proof (`src/core/apiEngine.ts` L384–390, L427–430, L471):**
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
- **Production Impact:** A single transient DB read glitch right before a `POST`/`PATCH`/`DELETE` on a cold isolate can wipe persisted chats, messages, tasks, profiles, and configs by saving the seeded snapshot over live database rows.

---

### `AUDIT20-03` [HIGH] — Unbounded `NOT IN (?, ?, ...)` SQL Parameter Bindings Crash Cloudflare D1 at 100 Messages/Tasks + Unbounded Growth

- **Files & Lines:** `src/core/db/sqlStateStore.ts` (L608–613, L666–671, L714–721, L728–735, L772–779) & `src/core/apiEngine.ts` (L668–704, L800–815)
- **Category:** Cloudflare D1 Crash / Database Scalability
- **Root Cause:**
  1. `writeSnapshotWithD1Batch()` builds `DELETE ... WHERE chat_id = ? AND id NOT IN (?, ?, ...)` (binding `1 + validItemIds.length` parameters) and `DELETE FROM workspace_tasks WHERE id NOT IN (?, ?, ...)` (binding `validTaskIds.length` parameters). Cloudflare D1 enforces a **hard limit of 100 bound parameters per SQL query** (`D1_ERROR: too many SQL variables`). As soon as any single chat reaches **100 messages** (101 bound params) or the workspace reaches **101 tasks**, every single subsequent write fails permanently with `503 STORAGE_WRITE_FAILED`!
  2. Compounding this, `apiEngine.ts` enforces **zero cap** on message count per chat (`existing.push(newItem)`, L689) or total workspace tasks (`tasks.unshift(created)`, L809), and saves the entire snapshot (`persistState()`) on every write — so both D1 parameter limits and memory/KV payload size grow unboundedly over time.
- **Verbatim Source Proof (`src/core/db/sqlStateStore.ts` L714–722, L772–780):**
```ts
      } else {
        const placeholders = validItemIds.map(() => '?').join(', ');
        statements.push(
          d1
            .prepare(
              `DELETE FROM chat_messages WHERE chat_id = ? AND id NOT IN (${placeholders})`
            )
            .bind(chatId, ...validItemIds)
        );
      }
```
```ts
    } else {
      const placeholders = validTaskIds.map(() => '?').join(', ');
      statements.push(
        d1
          .prepare(
            `DELETE FROM workspace_tasks WHERE id NOT IN (${placeholders})`
          )
          .bind(...validTaskIds)
      );
    }
```
- **Verbatim Source Proof (`src/core/apiEngine.ts` L688–691, L800–810):**
```ts
        const prevChatState = { ...chat };
        existing.push(newItem);
        messagesByChatId.set(chatId, existing);
```
```ts
        const nextId = tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1;
        ...
        tasks.unshift(created);
```
- **Production Impact:** Any active Cloudflare D1 production deployment permanently stops accepting **all** config, chat, profile, and task writes once a single thread reaches 100 messages or tasks reach 101 items.

---

### `AUDIT20-04` [HIGH] — `npm start` Depends on `tsx`, Which Is Declared Under `devDependencies`

- **Files & Lines:** `package.json` (L14, L30–54)
- **Category:** Production Deployment Blocker (Node.js / Docker / VPS)
- **Root Cause:** The production start script runs `NODE_ENV=production tsx server.ts`, yet `"tsx": "^4.21.0"` is listed in `devDependencies` rather than `dependencies` (and there is no compiled `server.js` build step). In standard production installs (`npm ci --omit=dev` or `NODE_ENV=production npm install`), `tsx` is omitted and `npm start` immediately exits with `sh: 1: tsx: not found`.
- **Verbatim Source Proof (`package.json` L14, L44–54):**
```json
    "start": "NODE_ENV=production tsx server.ts",
```
```json
  "devDependencies": {
    "@cloudflare/workers-types": "^5.20261129.1",
    "@types/express": "^4.17.21",
    "@types/node": "^22.14.0",
    "@types/pg": "^8.23.1",
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "tsx": "^4.21.0",
    "typescript": "^7.0.2",
    "wrangler": "^4.170.0"
  },
```
- **Production Impact:** Node.js production deployments using `--omit=dev` crash on startup.

---

### `AUDIT20-05` [HIGH] — Wildcard CORS (`*`) Remains Default Even When `API_AUTH_TOKEN` Is Configured

- **Files & Lines:** `src/core/apiEngine.ts` (L109–115, L297), `server.ts` (L83), `functions/api/[[path]].ts` (L117–121)
- **Category:** Security / Cross-Origin Policy
- **Root Cause:** When `CORS_ALLOWED_ORIGIN` is not explicitly configured, `createApiEngine()` unconditionally defaults `corsOrigin` to `'*'` (L297) and emits `Access-Control-Allow-Origin: *` together with `Access-Control-Allow-Headers: Content-Type, Authorization, X-Api-Key` (L109–115) — even when `API_AUTH_TOKEN` is enabled to protect a private API deployment.
- **Verbatim Source Proof (`src/core/apiEngine.ts` L109–115, L297–298):**
```ts
function buildCorsHeaders(corsOrigin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': corsOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Api-Key',
  };
}
```
```ts
  const corsOrigin = options.corsOrigin?.trim() || '*';
  const expectedAuthToken = options.apiAuthToken?.trim() || '';
```
- **Production Impact:** Any external origin can issue cross-origin API calls against token-protected deployments unless the operator remembers to manually set `CORS_ALLOWED_ORIGIN`. When `API_AUTH_TOKEN` is set and `CORS_ALLOWED_ORIGIN` is empty, cross-origin wildcard access should not be emitted by default (same-origin requests work without `Access-Control-Allow-Origin: *`).

---

### `AUDIT20-06` [HIGH] — Initial API Hydration Forces `mobileShowThread: true` on Every Mobile Page Load

- **Files & Lines:** `src/App.tsx` (L247–255) & `src/core/workspaceStore.ts` (L197–210)
- **Category:** Mobile UX / Initial Routing Bug
- **Root Cause:** `createBootWorkspaceState()` initializes `mobileShowThread: false` so mobile users land on the Chats inbox list. However, when `refreshFromApi(true)` finishes initial hydration, it dispatches `{ type: 'SELECT_CHAT', chatId: hydratedConfig.site.defaultChatId }` (L251–254). In `workspaceReducer`, `SELECT_CHAT` unconditionally sets `mobileShowThread: true` (L202) and marks that chat as read locally! As a result, every mobile visitor opening the app is immediately forced out of the inbox list straight into Chat #4's thread view.
- **Verbatim Source Proof (`src/App.tsx` L247–255):**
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
- **Verbatim Source Proof (`src/core/workspaceStore.ts` L197–204):**
```ts
    case 'SELECT_CHAT':
      return {
        ...state,
        activeChatId: action.chatId,
        activeView: 'chats',
        mobileShowThread: true,
        isInChatSearchOpen: false,
        inChatSearchQuery: '',
```
- **Production Impact:** On mobile viewports (`< md`), loading the app hides the conversation list immediately after boot hydration and opens the default thread instead.

---

### `AUDIT20-07` [MEDIUM] — Missing `Content-Type` Header Bypasses `415 UNSUPPORTED_MEDIA_TYPE`

- **Files & Lines:** `src/core/apiEngine.ts` (L216–230)
- **Category:** Input Validation / HTTP Semantics
- **Root Cause:** `readJsonBody()` checks `if (contentType && !contentType.toLowerCase().includes('application/json'))`. When a mutating request carries a non-empty JSON body with **no** `Content-Type` header at all (`contentType === null`), the guard evaluates to `false` and parses the payload anyway instead of returning `415 UNSUPPORTED_MEDIA_TYPE`.
- **Verbatim Source Proof (`src/core/apiEngine.ts` L216–230):**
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
- **Production Impact:** Requests sent without `Content-Type: application/json` bypass content-type enforcement on non-empty bodies.

---

### `AUDIT20-08` [MEDIUM] — `POST /api/workspace/tasks` Persists Non-Existent `linkedChatId`

- **Files & Lines:** `src/core/apiEngine.ts` (L787–798) & `src/core/db/schema.ts` (L61–69)
- **Category:** Backend Referential Integrity
- **Root Cause:** `POST /api/workspace/tasks` validates that `linkedChatId` is a positive safe integer, but never checks whether a chat with that ID actually exists in `chats` (and `workspace_tasks.linked_chat_id` has no foreign key constraint). Submitting `{ "title": "Check", "linkedChatId": 999999 }` returns `201` and persists an orphaned `linkedChatId`.
- **Verbatim Source Proof (`src/core/apiEngine.ts` L787–798):**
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
```
- **Production Impact:** Orphaned `linkedChatId` values can be stored via the API and produce broken chat links in Workspace tasks.

---

### `AUDIT20-09` [MEDIUM] — Pressing `Escape` Inside Page-Local Popups Also Triggers Global `HANDLE_ESCAPE` and Exits View

- **Files & Lines:** `src/App.tsx` (L349–357), `src/core/workspaceStore.ts` (L341–362), `src/components/trgpages/SupportPage/trgPopup.tsx` (L76–82), `src/components/trgpages/windowsLight/trgPopup.tsx` (L109–115), `src/components/entryPages/WorkspacePage/entryPopup.tsx` (L22–28), `src/components/entryPages/ChatsPage/entryPopup.tsx` (L25–30)
- **Category:** Keyboard / Modal UX Bug
- **Root Cause:** `App.tsx` attaches a global `window` `keydown` listener that unconditionally dispatches `{ type: 'HANDLE_ESCAPE' }` whenever `event.key === 'Escape'`. Meanwhile, page-local popups (`WorkspaceEntryPopup`, `SupportTrgPopup`, `MainDialogTrgPopup`, `ChatsEntryPopup`) attach their own separate `window` `keydown` listeners without blocking the global listener (which is registered earlier on `window` and does not check `event.defaultPrevented`). Because `workspaceReducer`'s `HANDLE_ESCAPE` only knows about `state.entryPopup.isOpen` (not page-local modal state), pressing `Escape` to dismiss `SupportTrgPopup` or `MainDialogTrgPopup` closes the popup **and simultaneously returns the user from Support/DemoDesk back to Chats** (`return-chats`). Similarly, pressing `Escape` inside `WorkspaceEntryPopup` exits Workspace back to Chats, and pressing `Escape` on `ChatsEntryPopup` also clears `searchQuery`.
- **Verbatim Source Proof (`src/App.tsx` L349–357 & `src/core/workspaceStore.ts` L341–362):**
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
```ts
    case 'HANDLE_ESCAPE': {
      if (state.entryPopup.isOpen) {
        return {
          ...state,
          entryPopup: { ...state.entryPopup, isOpen: false },
        };
      }
      if (state.isInChatSearchOpen) {
        return { ...state, isInChatSearchOpen: false, inChatSearchQuery: '' };
      }
      const result = resolveEscapeAction({
        searchQuery: state.searchQuery,
        activeView: state.activeView,
      });
      if (result === 'clear-search') {
        return { ...state, searchQuery: '' };
      }
      if (result === 'return-chats') {
        return { ...state, activeView: 'chats' };
      }
      return state;
    }
```
- **Production Impact:** Pressing `Escape` to close a confirmation or preview dialog unexpectedly kicks the user out of the current page.

---

### `AUDIT20-10` [MEDIUM] — Missing Request Sequence Guard on `handleSelectChat` & Missing In-Flight Double-Submit Guard on Message/Ticket Submit

- **Files & Lines:** `src/App.tsx` (L458–501), `src/pages/trg/SupportPage/Page.tsx` (L69–99)
- **Category:** Frontend Concurrency / State Race
- **Root Cause:**
  1. `handleSelectChat(chatId)` fires `fetchChatMessages(chatId)` with no request sequence/staleness guard. If a user clicks Chat A and quickly sends a message (or switches Chat A → B → A) while an older `fetchChatMessages(A)` is still in flight, the stale `MERGE_CHAT_THREAD` response overwrites the newly appended message in client state.
  2. `handleSendMessage` (L484–501) and `SupportPage.handleSubmit` (L69–99) do not track an in-flight `isSubmitting` guard, allowing rapid double-clicks or double-Enter presses to send duplicate messages or duplicate support tickets.
- **Verbatim Source Proof (`src/App.tsx` L458–501):**
```tsx
  const handleSelectChat = async (chatId: number) => {
    const previousChat = chatsRef.current.find((c) => c.id === chatId);
    dispatch({ type: 'SELECT_CHAT', chatId });
    const [readRes, messagesRes] = await Promise.all([
      markChatRead(chatId),
      fetchChatMessages(chatId),
    ]);
    ...
    if (messagesRes.ok) {
      dispatch({
        type: 'MERGE_CHAT_THREAD',
        chatId,
        items: messagesRes.data.items,
      });
    } else if (readRes.ok) {
      dispatch({ type: 'SET_ERROR_BANNER', message: messagesRes.error });
    }
  };

  const handleSendMessage = async (text: string, clearDraft = true) => {
    if (!activeChat) return;
    const trimmed = text.trim();
    if (!trimmed) return;

    const res = await sendChatMessage(activeChat.id, trimmed);
```
- **Production Impact:** Under high latency or rapid user input, newly sent messages can temporarily vanish from UI state or duplicate messages/tickets can be created.

---

### `AUDIT20-11` [MEDIUM] — `SupportPage` Hardcodes Misleading Connectivity Error & Lacks Subject/Details `maxLength` Guards

- **Files & Lines:** `src/pages/trg/SupportPage/Page.tsx` (L71–94, L204–222)
- **Category:** Frontend Validation & Error Reporting
- **Root Cause:**
  1. `SupportPage` prepends `[Support: ${targetRouteMeta.category}] ` (up to `32` characters for `Account Diagnostics`) to the user's subject (L82) without any client-side subject length validation or `maxLength` attribute on `<input>`/`<textarea>` (L204–222). Entering a 175-character subject causes `POST /api/workspace/tasks` to reject with `400 INVALID_TASK_TITLE` (exceeding 200 chars).
  2. When `onSubmitTicket(...)` returns `false`, L90–92 always displays the hardcoded string `'Unable to submit support ticket. Please verify server connectivity and try again.'` — even when the real failure was `400 INVALID_TASK_TITLE`, `401 UNAUTHORIZED`, or `429 RATE_LIMITED`.
- **Verbatim Source Proof (`src/pages/trg/SupportPage/Page.tsx` L82–94):**
```tsx
    const ticketTitle = `[Support: ${targetRouteMeta.category}] ${trimmed}`;
    const result = await onSubmitTicket(
      ticketTitle,
      activeChat?.id,
      trimmedDetails || undefined
    );
    if (result === false) {
      setSubmittedTitle(null);
      setErrorMsg(
        'Unable to submit support ticket. Please verify server connectivity and try again.'
      );
      return;
    }
```
- **Production Impact:** Users hitting validation, auth, or rate-limit errors receive an inaccurate "verify server connectivity" message instead of the actual reason.

---

### `AUDIT20-12` [MEDIUM] — Hardcoded `TRG_PAGE_REGISTRY` & Static `WorkspacePage` Import Break Clean Page Uninstall via `/manage/`

- **Files & Lines:** `src/trgCore/trgRouting.ts` (L33–167), `manage/app.js` (L578–589), `src/App.tsx` (L55), `src/runner/entryRouting.tsx` (L13)
- **Category:** Modularity / `/manage/` Page Uninstall Integrity
- **Root Cause:**
  1. Unlike `entryRouting.tsx` (which builds `ENTRY_PAGE_REGISTRY` dynamically from `INSTALLED_ENTRY_MANIFESTS`), `trgRouting.ts` hardcodes all 4 built-in target routes (`support-help`, `support-privacy`, `support-account`, `windows-light`) directly into `TRG_PAGE_REGISTRY` without filtering by `INSTALLED_TRG_MANIFESTS`. If a user removes `SupportPage` or `windowsLight` via `/manage/`, those routes remain listed in `TRG_PAGE_LIST` even though their component packages are uninstalled.
  2. In `manage/app.js` L578–589, `confirmDeletePage()` only blocks deleting the last remaining page in a group (`sameGroup.length <= 1`), allowing deletion of `workspace-control` (`src/pages/entry/WorkspacePage/`). However, `src/App.tsx` L55 statically imports `WorkspacePage` directly (`import { WorkspacePage } from './entryPages'`), so exporting a ZIP after deleting `workspace-control` breaks `tsc` and `vite build`.
- **Verbatim Source Proof (`src/trgCore/trgRouting.ts` L162–167 & `manage/app.js` L578–586):**
```ts
mergeInstalledTargetManifests(
  TRG_PAGE_REGISTRY as Record<string, TrgPageConfig>,
  INSTALLED_TRG_MANIFESTS
);

export const TRG_PAGE_LIST: TrgPageConfig[] = Object.values(TRG_PAGE_REGISTRY);
```
```js
window.confirmDeletePage = function (pageId) {
  const m = session.manifests.find((x) => x.pageId === pageId);
  if (!m) return;
  const sameGroup = session.manifests.filter((x) => x.group === m.group);
  if (sameGroup.length <= 1) {
    showToast('error', `Cannot delete the last remaining ${m.group} page.`);
    return;
  }
```
- **Production Impact:** Uninstalling built-in target pages leaves phantom routes in `TRG_PAGE_LIST`, and uninstalling `workspace-control` in `/manage/` produces a broken exported project archive.

---

### `AUDIT20-13` [MEDIUM] — `TopNav` Announces `"Notifications, 13 unread"` When Unread Count Is `0`

- **Files & Lines:** `src/components/entryPages/ChatsPage/layout/TopNav.tsx` (L128–132) & `src/components/entryPages/ChatsPage/page.config.tsx` (L83)
- **Category:** Accessibility (`aria-label`) Bug
- **Root Cause:** When `notificationsCount === 0`, `TopNav` falls back to `config.notificationsLabel` for the bell button's `aria-label`. The default value in `page.config.tsx` L83 (and `src/pages/entry/ChatsPage/page.manifest.json`) is hardcoded as `'Notifications, 13 unread'`. Screen readers therefore announce 13 unread notifications when the user has 0 unread messages.
- **Verbatim Source Proof (`src/components/entryPages/ChatsPage/layout/TopNav.tsx` L128–132 & `page.config.tsx` L81–84):**
```tsx
          aria-label={
            notificationsCount > 0
              ? `Notifications, ${notificationsCount} unread`
              : config.notificationsLabel
          }
```
```ts
  topNav: {
    searchPlaceholder: 'Search Facebook',
    notificationsLabel: 'Notifications, 13 unread',
  },
```
- **Production Impact:** Incorrect screen-reader announcement whenever all chats are read.

---

### `AUDIT20-14` [LOW] — Express Omits `Permissions-Policy` Header & Error-Handler `Cache-Control`/CORS Headers

- **Files & Lines:** `server.ts` (L92–97, L144–161) vs `public/_headers` (L5)
- **Category:** Express / Cloudflare Header Parity
- **Root Cause:**
  1. `public/_headers` sets `Permissions-Policy: camera=(), microphone=(), geolocation=()` for Cloudflare Pages responses, whereas `server.ts` L92–97 sets only `X-Content-Type-Options`, `X-Frame-Options`, and `Referrer-Policy`.
  2. When Express's `express.raw({ limit: '100kb' })` rejects an oversized body or an unhandled middleware error occurs (`server.ts` L144–161), the error middleware sends `413` / `500` JSON without `Cache-Control: no-store` or the configured CORS headers (unlike `apiEngine.ts`'s `errorResponse()`).
- **Verbatim Source Proof (`server.ts` L92–97, L144–161):**
```ts
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
```
```ts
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
- **Production Impact:** Minor response-header parity drift between Node Express and Cloudflare Pages deployments.

---

### `AUDIT20-15` [LOW] — `InstagramEntryPage` Inherits Hidden `activeFilter` With No Filter UI

- **Files & Lines:** `src/App.tsx` (L446–450, L851) & `src/pages/entry/InstagramEntryPage/Page.tsx` (L54–181)
- **Category:** Cross-Provider UX Consistency
- **Root Cause:** `App.tsx` passes `filteredChats` (computed with `state.activeFilter` from `ChatsPage`, e.g., `'Unread'`, `'Groups'`, `'Communities'`) into `EntryPageRenderer` → `InstagramEntryPage`. However, `InstagramEntryPage` renders only a search box and no filter pills or active-filter badge — so switching providers while `'Unread'` or `'Groups'` is selected silently hides other conversations with no visible cue unless zero conversations match.
- **Verbatim Source Proof (`src/App.tsx` L446–450):**
```tsx
  const filteredChats = filterChats(
    state.chats,
    state.searchQuery,
    state.activeFilter
  );
```
- **Production Impact:** Users switching from Facebook Messenger (with a filter chip active) to Instagram Direct see an unexplained subset of chats.

---

### `AUDIT20-16` [LOW] — `/manage/` Array Validation, `URL.revokeObjectURL` Timing & `pageManifest.ts` Array Patch Copy

- **Files & Lines:** `manage/app.js` (L530–545, L787–792) & `src/core/pageManifest.ts` (L173–182)
- **Category:** Dev Tooling & Dynamic Manifest Validation Hardening
- **Root Cause:**
  1. `manage/app.js` L530–545 (`applyFlatEdit` for `array` rows) parses user JSON with `JSON.parse(raw)` and checks `Array.isArray(parsed)` but does not run `hasForbiddenKeyDeep(parsed)` before storing into `r.value`.
  2. `manage/app.js` L787–792 (`exportCleanZip`) calls `URL.revokeObjectURL(url)` synchronously immediately after `a.click()`, which can abort downloads in some browsers (Safari/Firefox) before the download handler resolves the Blob URL.
  3. `src/core/pageManifest.ts` L173–182 (`validateConfigPatchAgainstShape`) accepts any array (`patch[key] = [...rawVal]`) without checking element types or nested forbidden keys (`__proto__`, `constructor`, `prototype`) for future installed page packages that declare array-typed config fields.
- **Verbatim Source Proof (`manage/app.js` L530–539, L787–792 & `src/core/pageManifest.ts` L173–182):**
```js
  } else if (r.type === 'array') {
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) { ... }
      r.value = parsed;
    }
```
```js
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${session.projectName}-updated.zip`;
  a.click();
  URL.revokeObjectURL(url);
```
```ts
    if (Array.isArray(baseVal)) {
      if (!Array.isArray(rawVal)) {
        return {
          ok: false,
          error: `${fieldPath} must be an array.`,
        };
      }
      patch[key] = [...rawVal];
      continue;
    }
```
- **Production Impact:** Minor edge-case risks in dev ZIP download reliability and future third-party page packages using array config fields.

---

### `AUDIT20-17` [LOW] — 9 Verified Markdown / Docs / FeatureList vs Live Source Code Mismatches

Full itemized list with exact doc lines and live code proof is provided in **Section 5** below.

---

## 5. Markdown / Docs / FeatureList vs Actual Source Code Mismatches

Direct line-by-line comparison of `/README.md` and `/docs/**` against live TypeScript source files verified **9 concrete documentation mismatches** (`README.md` itself is accurate; all 9 mismatches live inside `docs/`):

| # | Document File & Exact Lines | What the Doc Claims | What the Live Source Code Actually Does |
| :-: | :--- | :--- | :--- |
| **1** | `docs/api/functions.md` L97 | `filterChats` performs substring match against "`name`, `lastMsg`, or `subtitle`" | `src/data/mockChats.ts` L238 searches **only `chat.name`** (`chat.name.toLowerCase().includes(normalizedQuery)`); `ChatItem` has no `subtitle` property. |
| **2** | `docs/api/functions.md` L77 | `deleteWorkspaceTask(taskId)` returns `{ deletedId: number }` | `src/core/apiClient.ts` L270–275 and `src/core/apiEngine.ts` L837 return `{ deletedId: number; tasks: WorkspaceTask[] }`. |
| **3** | `docs/api/functions.md` L87 | `workspaceReducer` handles **29** `WorkspaceAction` variants (omits `MERGE_CHAT_THREAD`) | `src/core/workspaceStore.ts` L58–98 defines **30** `WorkspaceAction` variants, including `MERGE_CHAT_THREAD` (L79, handled at L232–239). |
| **4** | `docs/reference/configuration.md` L41 | `profiles.randomizeOnReload` default is `true` | `src/App.Config.ts` L205 sets `randomizeOnReload: false`. |
| **5** | `docs/reference/configuration.md` L69 | `PG_SSL` documents only `'require'`/`'true'` and `'false'`/`'disable'` | `src/core/db/nodeDbAdapter.ts` L124 also supports `'no-verify'` (opt-in self-signed cert override). |
| **6** | `docs/reference/configuration.md` L72 | `FORCE_SYNC_ON_READ` default is `'false'` across both `server.ts` and `functions/api/[[path]].ts` | `functions/api/[[path]].ts` L113–116 defaults `forceSyncOnRead` to **`true`** whenever `DB`, `DATABASE_URL`, or `APP_STATE_KV` is bound; `server.ts` L76–82 defaults it to **`true`** for `postgresql` / `neon` drivers. |
| **7** | `docs/development/testing.md` L11, L18; `docs/development/release-process.md` L21; `docs/coverage-and-qa-report.md` L40, L51 | Claims **`58` tests across `13` files** (and `testing.md` L11 omits `'scripts/manageApp.test.ts'`) | `package.json` L24 runs **`90` tests across `16` test files**, including `'scripts/manageApp.test.ts'`. |
| **8** | `docs/coverage-and-qa-report.md` L27, L28, L61, L63 | Claims `11` client request functions, `28` `WorkspaceAction` variants, **"No Built-In HTTP Authentication"**, and **"No In-App Browser URL History Sync"** | Live code has **14** HTTP functions in `src/core/apiClient.ts`, **30** `WorkspaceAction` variants, built-in constant-time **`API_AUTH_TOKEN` + `REQUIRE_AUTH_FOR_READS`** (`src/core/apiEngine.ts` L1040–1051), and live **`window.history.replaceState` + `popstate`** URL sync (`src/App.tsx` L359–413). |
| **9** | `docs/architecture/codebase-structure.md` L9–28 | Describes `src/entryPages/` and `src/trgpages/` as the page directories and omits `src/pages/{entry,trg}/`, `src/generated/`, `scripts/sync-pages.ts`, and `manage/` | Live architecture stores self-contained page packages in `src/pages/{entry,trg}/<Page>/`, generates `src/generated/pages.{manifest,ui}.gen.ts` via `scripts/sync-pages.ts`, keeps `src/entryPages/` & `src/trgpages/` as compatibility shims, and hosts dev-only `/manage/`. |

---

## 6. High-Level Recommended Phase Grouping Summary (Overview Only — No Implementation Plan Created Yet)

> **Note:** Per instructions, this report does **not** create an implementation plan or modify any code. The table below summarizes the cleanest, lowest-risk phasing structure to resolve all **17** verified findings (`AUDIT20-01`–`AUDIT20-17`) once approved for planning:

| Recommended Phase | Target Scope | Findings Addressed | Priority |
| :--- | :--- | :--- | :---: |
| **Phase 01** | **Backend, Security, D1 Scalability & Node Production Runtime** (Rate-limit before auth check, fail-closed `syncFromPersistence` on mutations, chunked/capped D1 `NOT IN` & bounded message/task caps, `tsx` production start fix, safe CORS default when `API_AUTH_TOKEN` is set, strict `415` on missing `Content-Type`, `linkedChatId` existence check, Express header parity) | `AUDIT20-01`, `AUDIT20-02`, `AUDIT20-03`, `AUDIT20-04`, `AUDIT20-05`, `AUDIT20-07`, `AUDIT20-08`, `AUDIT20-14` | **Critical / High** |
| **Phase 02** | **Frontend Mobile UX, Escape Isolation, Concurrency & Accessibility** (Fix boot hydration `mobileShowThread` hijack, isolate page-local popup `Escape` from global `HANDLE_ESCAPE`, add sequence guard on `handleSelectChat` + in-flight guards on message/ticket submit, real API error passthrough + `maxLength` on `SupportPage`, fix `TopNav` `0`-unread `aria-label`, Instagram filter visibility/reset) | `AUDIT20-06`, `AUDIT20-09`, `AUDIT20-10`, `AUDIT20-11`, `AUDIT20-13`, `AUDIT20-15` | **High / Medium** |
| **Phase 03** | **Modularity, Target Registry Sync & `/manage/` Hardening** (Filter `TRG_PAGE_REGISTRY` by `INSTALLED_TRG_MANIFESTS`, protect required `workspace-control` core page in `/manage/`, harden array validation in `manage/app.js` & `pageManifest.ts`, defer `URL.revokeObjectURL` on ZIP export) | `AUDIT20-12`, `AUDIT20-16` | **Medium / Low** |
| **Phase 04** | **Developer Docs & FeatureList 100% Parity Sync + Full Verification** (Resolve all 9 verified drift items across `docs/` and sync `project/` + `notes/` ledgers) | `AUDIT20-17` (9 doc items) | **Low** |
