# Full-Project Forensic Audit Report (Admin Panel Backend, Public Site Management, Multi-DB/Edge Core, `/manage/` & Docs Parity)

**Audit Type:** Strictly Source-Code & Live-CLI Forensic Audit Only (**Zero Code Edits — Zero Implementation Plan Created**)  
**Locked Baseline:** **Baseline 41** (`notes/BASELINE/41_POST_ADMIN_V2_SIDEBAR_UI_UPDATE_BASELINE_FREEZE.md`)  
**Compact Audit Scope:** Admin Panel Backend (`src/core/apiEngine.ts`, `admin/`), Persistence & Edge Runtimes (`src/core/db/*`, `server.ts`, `functions/api/*`), Public Site Management & Core (`src/App.Config.ts`, `src/App.tsx`, `src/runner/*`, `src/trgCore/*`, `src/pages/**`, `src/components/**`, `src/core/{apiClient,workspaceStore}.ts`), Dev Tool (`manage/`), and Repository Markdown/Metadata Parity (`docs/`, `project/`, `manage/docs/`, `admin/CLOUDFLARE-DEPLOY.md`, `metadata.json`).

---

## Live Baseline Verification Snapshot (Executed Before Report Generation)

| Check | Command | Exact Result | Notes |
| :--- | :--- | :--- | :--- |
| Automated Test Suite | `npm test` (`tsx --test`) | **PASS (`114 / 114`, `0` fail, `duration_ms 4613.34`)** | `17` test files; `pretest` ran `pages:sync` (`2` entry + `2` trg pages) |
| TypeScript Triple Lint | `npm run lint` | **PASS (`0` errors)** | `tsc --noEmit` + `tsc -p functions/tsconfig.json --noEmit` + `admin` typecheck |
| Root Vite Production Build | `npm run build` | **PASS (`602ms`)** | `1720` modules -> `dist/` (`vendor-react` `404.37 kB`, `index` `126.37 kB`) |
| Standalone Admin V2 Build | `npm run build:admin` | **PASS (`468ms`, WITH WARNING)** | `1681` modules -> `admin/dist/` (`index-C8dhu0DQ.js`: **`510.49 kB` > `500 kB` chunk warning**) |

---

## Executive Summary Scorecard

| Category | Verified Count | Breakdown / Scope |
| :--- | :---: | :--- |
| **Verified Production-Working Subsystems (`PROD-WORK`)** | **5 Domains** | Admin Backend & Auth (`apiEngine.ts`), 7-Table Multi-DB (`sqlStateStore.ts` + adapters), Admin V2 SPA (`admin/src/*`), Read-Only Public SPA (`src/*`), Dev Page Manager (`manage/*`) |
| **Demo-Only / Intentionally Read-Only / Mockup Surfaces (`DEMO-01`..`DEMO-06`)** | **6 Surfaces** | Non-home `TopNav` demo tabs, read-only public chat UI (`403 ADMIN_ONLY`), ephemeral read clearing, static Customize chat text, `windowsLight` Lorem Ipsum mockup, `9`-chat baseline dataset |
| **Markdown / Docs / Metadata vs Live Code Mismatches (`DOC-01`..`DOC-08`)** | **8 Drift Items** | `docs/reference/compatibility.md`, `docs/api/modules.md`, `docs/getting-started/quickstart.md`, `docs/development/testing.md`, `docs/guides/configuration.md`, `manage/docs/*`, `project/*`, `metadata.json` / `admin/` / `manage/` naming & deploy notes |
| **Production Bugs & Release Blockers (`BUG-01`..`BUG-14`)** | **14 Bugs** | **`6` High**, **`6` Medium**, **`2` Low** |

---

## Section 1 — Verified Production-Working Features (`PROD-WORK`)

All capabilities listed below are confirmed working end-to-end against live source code and automated test coverage:

1. **Web-Standard Admin & Public API Engine (`src/core/apiEngine.ts:460–1732`):**
   - Zero-Node `createApiEngine()` serves `GET /api/config` (with weak/strong `ETag` + `304 Not Modified` + conditional `Cache-Control`), `PATCH /api/admin/config`, `GET /api/admin/config/history`, `POST /api/admin/config/rollback`, `GET /api/admin/schema`, `POST /api/admin/chats/profiles`, `GET /api/chats`, `GET /api/chats/:id/messages`, `/api/admin/chats/:id/{messages,read,mute}` + `PATCH /api/admin/chats/:id` + `DELETE /api/admin/chats/:id/messages/:messageId`, `/api/admin/tasks` (`GET/POST/PATCH/DELETE`), and `HEAD|GET /api/{,admin/}health`.
   - Constant-time token comparison (`timingSafeStringEqual`), pre-auth brute-force IP rate limiting (`429 RATE_LIMITED`), mutating per-IP rate limiting, strict `100kb` payload limit (`413`), `Content-Type: application/json` gate (`415`), prototype-pollution key blocks, and serialized `withMutationLock()` with in-memory rollback when persistence fails (`503 STORAGE_WRITE_FAILED`).
   - All legacy public write endpoints (`/api/config` `PATCH`, `/api/chats/profiles` `POST`, `/api/chats/:id/*`, `/api/workspace/tasks*`) consistently enforce `403 ADMIN_ONLY`.
2. **7-Table Normalized SQL & Edge Persistence (`src/core/db/schema.ts`, `sqlStateStore.ts`, `nodeDbAdapter.ts`, `edgeDbAdapter.ts`, `kvStateStore.ts`):**
   - Parameterized `db.sql\`...\`` persistence across `7` ANSI SQL tables (`app_config`, `page_configs`, `config_history`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`), supporting Node `sqlite` (`node:sqlite`), PostgreSQL (`pg`), Neon HTTP, Cloudflare D1 (`<=100` chunked batching), and Workers KV (`APP_STATE_KV`).
3. **Standalone React 19 + Vite 8 + Tailwind CSS v4 Admin Control Center V2 (`admin/src/*`):**
   - Zero-coupled SPA with Token Auth Gate (`AuthGate`), Live Overview metrics (`OverviewSection`), Schema-driven Global & Per-Page Config editor (`ConfigSection`) with sticky save bar & discard/reset flows, Live Data CRUD across Hybrid Profiles / Chats / Messages / Tasks (`LiveDataSection`), 10-slot Config History & One-Click Rollback (`HistorySection`), Raw JSON Export/Validate/Apply (`JsonInspectorSection`), Cross-Origin PostMessage / Iframe Live Public Preview (`LivePreviewPane`), Light/Dark theme persistence, and URL `?section=` state sync (`admin/src/App.tsx:139–151`).
4. **Config-Driven Read-Only Public SPA (`src/App.tsx`, `src/runner/*`, `src/trgCore/*`, `src/generated/*`):**
   - `GLOBAL_APP_CONFIG` hydration (`GET /api/config`), `EntryPageRenderer` (`ChatsPage`, `InstagramEntryPage`), `TrgPageRenderer` (`SupportPage`, `WindowsLightPage`), timed `ChatsEntryPopup`, manual `EntryPopup`, `autoTrgRouting` timer, `Escape` key hierarchy (`HANDLE_ESCAPE`), and `ErrorBoundary` wrapper (`src/main.tsx:7–9`).
5. **Dev-Only Modular Page Manager (`manage/`, `scripts/sync-pages.ts`):**
   - Strictly isolated to `NODE_ENV !== 'production'` (`server.ts:231–244`) and excluded from production bundles & clean ZIP exports (`manage/app.js:765–810`), backed by `pages:sync` codegen (`scripts/sync-pages.ts:1–195`).

---

## Section 2 — Demo-Only / Intentionally Read-Only / Mockup Surfaces (`DEMO-01`..`DEMO-06`)

| ID | Exact File & Line | Verbatim Code Proof | Actual Behavior |
| :--- | :--- | :--- | :--- |
| **`DEMO-01`** | `src/components/entryPages/ChatsPage/layout/TopNav.tsx:13-17, 83` | ```ts\n{ id: 'home', label: 'Home', icon: Home },\n{ id: 'tv', label: 'Video', icon: Tv },\n{ id: 'users', label: 'Friends', icon: Users },\n{ id: 'store', label: 'Marketplace', icon: Store },\n{ id: 'gaming', label: 'Gaming', icon: Gamepad2 },\n...\ntitle={tab.id === 'home' ? 'Home' : `${tab.label} (Demo tab)`}\n``` | `Video`, `Friends`, `Marketplace`, `Gaming` highlight tab indicator in local reducer state only; zero separate views or backend routes. |
| **`DEMO-02`** | `src/core/apiEngine.ts:705-711, 962-968, 1132-1141, 1280-1289` | ```ts\nreturn respondError(\n  403,\n  'Public chat mutations are disabled; use /api/admin/chats/*',\n  'ADMIN_ONLY'\n);\n``` | Public SPA (`ChatsPage`, `InstagramEntryPage`, `SupportPage`) is strictly read-only with no message composer or public mutation API calls. |
| **`DEMO-03`** | `src/core/workspaceStore.ts:177-183` | ```ts\nchats: action.preserveMobileView\n  ? state.chats\n  : state.chats.map((chat) =>\n      chat.id === action.chatId && (chat.isUnread || chat.hasBlueDot)\n        ? { ...chat, isUnread: false, hasBlueDot: false }\n        : chat\n    ),\n``` | Clicking an unread chat on the public site clears `isUnread` / `hasBlueDot` strictly in ephemeral client state; never persists to DB. |
| **`DEMO-04`** | `src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx:67-72` | ```tsx\ncase 'Customize chat':\n  return (\n    <div className="text-xs text-gray-600 bg-fb-bg rounded-lg p-3 flex items-center justify-between">\n      <span>{config.themeAccentText}</span>\n    </div>\n  );\n``` | `"Customize chat"` accordion only renders static configured string (`"Theme accent: Classic Blue"`), with no interactive theme/emoji picker. |
| **`DEMO-05`** | `src/pages/trg/windowsLight/Page.tsx:47-53`; `src/components/trgpages/windowsLight/page.config.tsx:64-98`; `backgroundResolver.ts:1-2` | ```ts\nconst handleDecision = (decision: 'allow' | 'deny') => {\n  setActionFeedback(\n    decision === 'allow'\n      ? pageConfig.mainDialogPopup.allowFeedback\n      : pageConfig.mainDialogPopup.denyFeedback\n  );\n};\n``` | `WindowsLightPage` (`DemoDesk Light Mockup`) contains Lorem Ipsum copy, local-only `Allow`/`Deny` banner feedback, and external Cloudinary fallback image. |
| **`DEMO-06`** | `src/data/mockChats.ts:33-127`; `src/data/profileGenerator.ts:55-63` | Baseline 9 chats (`CHAT_LIST`, `i.pravatar.cc` avatar URLs) | Pre-seeded demo roster until Admin switches profile mode to `builtin` or `auto`. |

---

## Section 3 — Markdown / Docs / Metadata vs Live Code Mismatches (`DOC-01`..`DOC-08`)

| ID | Doc / Metadata Location | Verbatim Doc Claim | Live Code Truth (`file:line`) |
| :--- | :--- | :--- | :--- |
| **`DOC-01`** | `docs/reference/compatibility.md:20-21` | `2. No Authentication / Multi-Tenant ACLs: /api/* endpoints assume same-origin SPA consumption and do not enforce per-user auth tokens...`<br>`3. One-Way URL Override Reading: ... in-app navigation does not update window.location.search via history.pushState.` | `src/core/apiEngine.ts:1624-1661` enforces `API_AUTH_TOKEN` on `/api/admin/*`, mutations, and optional reads; `src/App.tsx:313-341` mutates URL via `window.history.replaceState` (already conflicting with `docs/coverage-and-qa-report.md:66`). |
| **`DOC-02`** | `docs/api/modules.md:12, 28-29, 53, 65, 68` | Lists `6` SQL tables (`app_config`..`profile_state`), writable `apiClient.ts` exports (`updateAppConfig`, `sendChatMessage`, `createWorkspaceTask`), `28` reducer actions, and deleted `WorkspacePage` / `WorkspacePageComponents` / `WorkspaceEntryPopup`. | `src/core/db/schema.ts` has `7` tables (incl. `config_history`); `src/core/apiClient.ts` has `6` strictly read-only functions; `workspaceStore.ts` has `21` actions; `WorkspacePage` & components were deleted. |
| **`DOC-03`** | `docs/getting-started/quickstart.md:19, 70` | Shows `GET /api/health` returning `"runtime":"express-node"` and example calling `POST https://local.test/api/chats/profiles`. | `src/core/apiEngine.ts:1613-1618` omits `runtime` from public `/api/health`; `line 962-968` rejects `POST /api/chats/profiles` with `403 ADMIN_ONLY`. |
| **`DOC-04`** | `docs/development/testing.md:11, 18, 27`; `docs/coverage-and-qa-report.md:52`; `project/modules/data-and-testing.md:30` | Claim `98` tests across `16` files (`30` reducer actions!), `107 / 107`, and `58` across `13` files respectively. | Verified live run: **`114` tests passing across `17` test files**, and `workspaceReducer` handles `21` actions. |
| **`DOC-05`** | `docs/guides/configuration.md:57` | `apiTimeoutMs outside 500..15000` | `src/App.Config.ts:714-719` enforces **`500..60000`**. |
| **`DOC-06`** | `manage/docs/02-CREATE-ENTRY-PAGE-GUIDE.md:51, 57`; `manage/docs/03-CREATE-TRG-PAGE-GUIDE.md:50, 56, 67-69` | Boilerplate examples require deleted prop `onOpenWorkspace: () => void` and button `<button onClick={onOpenWorkspace}>Workspace</button>`. | `EntryPageRendererProps` (`src/runner/entryRouting.tsx:70-96`) and `TrgPageRendererProps` (`src/trgCore/TrgPageRenderer.tsx:7-17`) have no `onOpenWorkspace` prop. |
| **`DOC-07`** | `project/architecture/{server-and-api,state-and-routing}.md`; `project/modules/data-and-testing.md` | Still document deleted public `WorkspacePage`, `/api/workspace/tasks`, `PATCH /api/config`, `POST /api/chats/:id/messages`, `29` reducer actions, `6` SQL tables; completely omit `admin/` V2, `/api/admin/*`, and `config_history`. | Legacy docs lag behind `ADMIN-V2` + `PUBLIC-READONLY` refactors. |
| **`DOC-08`** | `metadata.json:5`; `admin/{package.json,wrangler.toml,index.html}`; `manage/{AGENTS.md,agent-index.json}`; `admin/CLOUDFLARE-DEPLOY.md:27` | `"majorCapabilities": ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]`, `"name": "test-project-admin"`, `"ha4k/Test-project"`, and CF fail-closed claim assuming `NODE_ENV=production`. | App uses zero Gemini API calls; Admin & Manage files retain template/placeholder names; `functions/api/[[path]].ts:108-118` relies on `NODE_ENV === 'production' || hasPersistentBinding` (Cloudflare Pages does not set `NODE_ENV` automatically). |

---

## Section 4 — Production Bugs & Release Blockers (`BUG-01`..`BUG-14`)

### High Severity Bugs (`BUG-01` .. `BUG-06`)

#### `BUG-01` [HIGH] — `routing.triggerTargetMap` Key Deletions Silently Resurrected on Server Save
- **Files:** `src/App.Config.ts:312-315, 374-387` · `src/core/apiEngine.ts:728`
- **Verbatim Proof (`src/App.Config.ts:312-315, 374-387`):**
```ts
    routing: {
      ...base.routing,
      triggerTargetMap: { ...base.routing.triggerTargetMap },
    },
...
    if (isPlainObject(override.routing.triggerTargetMap)) {
      for (const [trigger, targetId] of Object.entries(
        override.routing.triggerTargetMap
      )) {
        const cleanTrigger = trigger.trim();
        if (
          cleanTrigger &&
          !FORBIDDEN_MAP_KEYS.has(cleanTrigger) &&
          isTrgRouteId(targetId)
        ) {
          safeBase.routing.triggerTargetMap[cleanTrigger] = targetId;
        }
      }
    }
```
- **Verbatim Call (`src/core/apiEngine.ts:728`):**
```ts
appConfig = resolveGlobalAppConfig(validation.patch, appConfig);
```
- **Impact:** Deleting a trigger entry in Admin V2 (`ConfigSection.tsx:343-351` or `JsonInspectorSection.tsx:50-51`) sends an updated map omitting the removed key, but `resolveGlobalAppConfig` initializes `safeBase.routing.triggerTargetMap` from `base` and only inserts/overwrites keys present in `override`. Deleted trigger keys immediately come back after saving.
- **Fix Direction:** When `isPlainObject(override.routing?.triggerTargetMap)` is supplied via `PATCH /api/admin/config`, replace `safeBase.routing.triggerTargetMap` with the validated keys from `override` (while still supporting partial patch semantics cleanly or passing empty sentinel / replacement semantics explicitly in `PATCH`).

---

#### `BUG-02` [HIGH] — `ConfigSection.tsx` Drops Keyboard Focus After 1 Keystroke in Newly Added `triggerTargetMap` Rows
- **File:** `admin/src/components/ConfigSection.tsx:134-148, 295, 305-309, 363-368`
- **Verbatim Proof:**
```tsx
// Lines 138-145:
    if (flatStringMap && value && typeof value === 'object' && !Array.isArray(value)) {
      setMapRows(
        Object.entries(value as Record<string, string>).map(([k, v], i) => ({
          id: i + 1,
          key: k,
          val: v,
        }))
      );
    }

// Line 295:
<div key={row.id} className="...">

// Lines 363-368:
nextRowIdRef.current += 1;
const defaultVal = targetRouteOptions[0] || '';
commitMapRows([
  ...mapRows,
  { id: nextRowIdRef.current, key: '', val: defaultVal },
]);
```
- **Impact:** Adding a row assigns `id: nextRowIdRef.current` (e.g., `1001`). Typing the very first non-empty character triggers `commitMapRows` -> `hasError = false` -> `onUpdatePath(pathParts, built)`. That updates `serializedValue`, firing `useEffect` at lines `134-148`, which overwrites every row's `id` to `i + 1`. Changing React `key={row.id}` (`1001` -> `5`) unmounts the focused `<Input>` mid-typing after a single keystroke.
- **Fix Direction:** Preserve existing row `id`s when syncing from `value` (or skip overwriting `mapRows` when the parsed key-value pairs already match `mapRows`).

---

#### `BUG-03` [HIGH] — Public App Permanently Stamps `?view=&entry=&trg=&chat=` Into Browser URL, Overriding Future Admin Config Changes on Reload
- **Files:** `src/App.tsx:156-158, 199-229, 313-341` · `src/App.Config.ts:176`
- **Verbatim Proof (`src/App.tsx:313-334`):**
```tsx
  useEffect(() => {
    if (
      !hasHydratedConfig ||
      !appConfig.routing.allowUrlOverride ||
      typeof window === 'undefined' ||
      typeof window.history?.replaceState !== 'function'
    ) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    params.set('view', state.activeView);
    params.set('entry', state.activeEntryPageId);
    params.set('trg', state.activeTrgPageId);
    params.set('chat', String(state.activeChatId));

    const nextSearch = `?${params.toString()}`;
    if (window.location.search !== nextSearch) {
      const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
      window.history.replaceState(null, '', nextUrl);
    }
  }, [hasHydratedConfig, appConfig.routing.allowUrlOverride, state.activeView, state.activeEntryPageId, state.activeTrgPageId, state.activeChatId]);
```
- **Verbatim Boot Precedence (`src/App.tsx:200-228`):**
```tsx
const urlOverrides = hydratedConfig.routing.allowUrlOverride
  ? initialUrlOverridesRef.current
  : {};
if (!urlOverrides.entry) { dispatch({ type: 'SET_ENTRY_PAGE', entryPageId: hydratedConfig.routing.activeEntryPageId }); }
if (!urlOverrides.trg) { dispatch({ type: 'SET_TRG_PAGE', trgPageId: hydratedConfig.routing.activeTrgPageId }); }
if (!urlOverrides.chat && ...) { dispatch({ type: 'SELECT_CHAT', chatId: hydratedConfig.site.defaultChatId, ... }); }
```
- **Impact:** Once any visitor opens `/` (`allowUrlOverride` defaults `true`), `replaceState` pins `?view=chats&entry=...&trg=...&chat=4` into the address bar. If the Admin subsequently changes `activeEntryPageId`, `activeTrgPageId`, `defaultView`, or `defaultChatId`, reloading the visitor's tab ignores the new server config because `initialUrlOverridesRef` now sees query parameters stamped by the prior session.
- **Fix Direction:** Either avoid writing default params into URL when navigating from defaults, track explicit user URL query overrides separately from in-app sync (`pushState`/`replaceState` opt-in or session-less clean URL unless user explicitly navigated), or re-evaluate URL sync policy when `allowUrlOverride` is enabled.

---

#### `BUG-04` [HIGH] — `GLOBAL_APP_CONFIG.profiles` (`defaultMode: 'auto'`, `defaultScope: 'all'`) Disconnected From Backend Initialization & `randomizeOnReload` Ignores `'auto'` Mode
- **Files:** `src/App.Config.ts:189-194` · `src/core/apiEngine.ts:506-507` · `src/App.tsx:106-143, 232-268`
- **Verbatim Proof (`src/App.Config.ts:189-194` vs `src/core/apiEngine.ts:506-507`):**
```ts
// src/App.Config.ts:189-194:
export const PROFILE_CONFIG_DEFAULTS: ProfileDefaultsConfig = {
  defaultMode: 'auto',
  defaultScope: 'all',
  randomizeOnReload: false,
  apiTimeoutMs: 3000,
};

// src/core/apiEngine.ts:506-507:
  let chats: ChatItem[] = CHAT_LIST.map((chat) => ({ ...chat }));
  let profileConfig: ProfileConfig = createDefaultProfileConfig();
```
- **Verbatim Client Randomizer (`src/App.tsx:249-268`):**
```tsx
      if (shouldRandomizeOnBoot) {
        const seed = createRandomSeed();
        const identities = generateUsaGirlIdentities(hydratedChats.length, seed);
        const randomizedChats = applyProfilesToChats(
          hydratedChats,
          identities,
          hydratedConfig.profiles.defaultScope,
          CHAT_LIST
        );
        ...
        sourceUsed: 'builtin-local',
```
- **Impact:** `appConfig.profiles.defaultMode` (`'auto'`) and `defaultScope` (`'all'`) are never read by `apiEngine.ts` (which unconditionally boots in `'default'` / `'direct'` baseline mode). Furthermore, enabling `profiles.randomizeOnReload = true` in Admin only runs local `generateUsaGirlIdentities` (`sourceUsed: 'builtin-local'`) instead of respecting `'auto'` mode (`randomuser.me`), and ceases working (`serverIsBaseline === false`) once Admin has saved any profile preset.
- **Fix Direction:** Clarify & connect `profiles.defaultMode` / `defaultScope` initialization/sync behavior between `apiEngine.ts` and `App.tsx`, and support `auto` (`randomuser.me` fetch with `builtin-fallback`) when `randomizeOnReload` executes.

---

#### `BUG-05` [HIGH] — Cloudflare Pages Functions Memory-Mode Leaves `/api/admin/*` Unauthenticated by Default + Full-Body RAM Buffering Before 100 KB Limit Check
- **Files:** `functions/api/[[path]].ts:108-136` · `wrangler.toml:6-24` · `src/core/apiEngine.ts:260-293`
- **Verbatim Proof (`functions/api/[[path]].ts:108-136`):**
```ts
    const isProductionEnv =
      typeof env?.NODE_ENV === 'string' &&
      env.NODE_ENV.trim().toLowerCase() === 'production';
    const parsedForceSyncOnRead = parseOptionalBool(env?.FORCE_SYNC_ON_READ);
    const hasPersistentBinding = Boolean(
      env?.DB ||
        (typeof env?.DATABASE_URL === 'string' &&
          env.DATABASE_URL.trim().length > 0) ||
        env?.APP_STATE_KV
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
- **Verbatim Body Check (`src/core/apiEngine.ts:260-283`):**
```ts
  const declaredLength = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declaredLength) && declaredLength > MAX_JSON_BODY_BYTES) {
    ...
  }
  let rawText: string;
  try {
    rawText = await request.text();
  } catch { ... }
  if (new TextEncoder().encode(rawText).byteLength > MAX_JSON_BODY_BYTES) {
```
- **Impact:**
  1. Cloudflare Pages does not inject `NODE_ENV=production` automatically, and `wrangler.toml:6-15` leaves `APP_STATE_KV` / `DB` commented out. Deploying to Cloudflare Pages without adding a binding leaves `shouldFailClosedAdmin === false` and `requireAdminAuth === undefined`, exposing all `/api/admin/*` routes completely unauthenticated if `API_AUTH_TOKEN` is unset (contradicting `admin/CLOUDFLARE-DEPLOY.md:27`).
  2. When a chunked HTTP client omits `Content-Length`, `readJsonBody` buffers the entire payload via `await request.text()` into Worker RAM *before* measuring byte size.
- **Fix Direction:** Fail closed for `/api/admin/*` whenever running on edge/Cloudflare unless explicitly opted in (`ALLOW_UNAUTHENTICATED_ADMIN === 'true'`, preserving test opts), and stream-cap request bodies at `MAX_JSON_BODY_BYTES` before decoding the full text string.

---

#### `BUG-06` [HIGH] — Hardcoded Static Core Imports Break Modular Page Removal & Generic Page Discovery Promised by `/manage/`
- **Files:** `src/App.Config.ts:11-35, 196-202, 279-296, 819-870` · `src/runner/entryRouting.tsx:13, 102` · `src/trgCore/TrgPageRenderer.tsx:4, 31` · `src/App.tsx:14`
- **Verbatim Proof:**
```ts
// src/runner/entryRouting.tsx:13, 102:
import { CHATS_ENTRY_PAGE_ID } from '../entryPages/ChatsPage';
...
  const PageComponent =
    ENTRY_PAGE_COMPONENTS[resolvedId] ??
    ENTRY_PAGE_COMPONENTS[CHATS_ENTRY_PAGE_ID] ??
    Object.values(ENTRY_PAGE_COMPONENTS)[0];

// src/trgCore/TrgPageRenderer.tsx:4, 31:
import { SUPPORT_TRG_PAGE_ID } from '../trgpages';
...
  const PageComponent =
    TRG_PAGE_COMPONENTS[trgConfig.componentPageId] ??
    TRG_PAGE_COMPONENTS[SUPPORT_TRG_PAGE_ID] ??
    Object.values(TRG_PAGE_COMPONENTS)[0];
```
- **Impact:** Removing built-in pages (`ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`) via `/manage/` breaks TypeScript compilation (`tsc --noEmit`) across `src/App.Config.ts`, `src/runner/entryRouting.tsx`, `src/trgCore/TrgPageRenderer.tsx`, and `src/App.tsx` (which directly imports `MainLayout, TopNav` from `ChatsPage/layout`), contradicting `manage/docs/02` and `03` automatic-discovery guarantees.
- **Fix Direction:** Drive fallback entry/target selection dynamically from `INSTALLED_ENTRY_MANIFESTS` / `INSTALLED_TRG_MANIFESTS` + `PAGE_MANIFESTS`, and decouple `MainLayout` / shell primitives into shared layout modules or optional adapters so any built-in page can be cleanly removed or swapped.

---

### Medium Severity Bugs (`BUG-07` .. `BUG-12`)

#### `BUG-07` [MEDIUM] — Admin V2 `LiveDataSection.tsx` Wipes Unsaved Task Drafts on Any Task Status Change + Missing Per-Row Concurrency Locks & Empty-Submit Feedback
- **File:** `admin/src/components/LiveDataSection.tsx:128-134, 162-178, 320-365, 632-690`
- **Verbatim Proof:**
```tsx
// Lines 128-134:
  const tasksSyncKey = tasks
    .map((t) => `${t.id}:${t.title}:${t.priority || 'normal'}:${t.details || ''}:${t.status}`)
    .join('|');
  useEffect(() => {
    setTaskDrafts({});
    setPendingDeleteTask(null);
  }, [tasksSyncKey, syncNonce]);

// Lines 164, 178:
if (msgBusy || !msgText.trim()) return;
...
if (taskBusy || !taskTitle.trim()) return;
```
- **Impact:** Changing task A's status dropdown immediately fires `onPatchTask`, changing `tasksSyncKey` and running `setTaskDrafts({})`, wiping unsaved title/priority/details drafts on tasks B and C. In addition, per-row Chat `Unread`/`Blue Dot`/`Muted`/`Save` buttons and Task `Status`/`Save` controls lack per-row busy guards (allowing overlapping racing `PATCH` calls), and empty Message/Task/Rename/TaskSave submissions either silently no-op or fire unnecessary `400` API calls.
- **Fix Direction:** Clear drafts selectively per saved task ID (or only on explicit `syncNonce` refresh), add per-row pending state locks, and surface inline/alert validation feedback on blank submits.

---

#### `BUG-08` [MEDIUM] — Admin V2 `ConfigSection.tsx` Empty Number Input Stale Save & Immediate Error Lockout on `+ Add Mapping`
- **File:** `admin/src/components/ConfigSection.tsx:169-174, 227-246, 362-369`
- **Verbatim Proof:**
```tsx
// Lines 232-240:
        onChange={(e) => {
          const raw = e.target.value;
          setNumDraft(raw);
          if (raw.trim() === '') return;
          const num = Number(raw);
          if (Number.isFinite(num)) {
            onUpdatePath(pathParts, num);
          }
        }}

// Lines 362-368:
            onClick={() => {
              nextRowIdRef.current += 1;
              const defaultVal = targetRouteOptions[0] || '';
              commitMapRows([
                ...mapRows,
                { id: nextRowIdRef.current, key: '', val: defaultVal },
              ]);
            }}
```
- **Impact:** Clearing a number field leaves `draftConfig` holding the previous number (often the last digit typed before clearing); clicking sticky **Save Changes** without blurring saves that unintended digit while the UI box looks empty. Clicking `+ Add Mapping` triggers empty-key validation error immediately, disabling sticky **Save Changes** before the user can type.
- **Fix Direction:** Propagate numeric invalid/empty validation to `onJsonErrorChange` (or revert cleanly before saving), and defer new empty-row validation errors until edit/blur or allow non-blocking draft state cleanly.

---

#### `BUG-09` [MEDIUM] — Persistence Bottlenecks: D1 Full-Table Delete+Reinsert Amplification, Health Probe Lock Blocking, `pg` Pool Tx Read Bypass & Unbounded Neon Timeout
- **Files:** `src/core/db/sqlStateStore.ts:477-478, 661-710` · `src/core/apiEngine.ts:1595, 1669` · `src/core/db/nodeDbAdapter.ts:236, 242, 272-276` · `functions/api/edgeDbAdapter.ts:151-153` · `functions/api/kvStateStore.ts:59-61`
- **Verbatim Proof:**
```ts
// src/core/db/sqlStateStore.ts:661, 682, 705 (D1 batch path):
statements.push(d1.prepare('DELETE FROM page_configs').bind());
...
statements.push(d1.prepare('DELETE FROM config_history').bind());
...
statements.push(d1.prepare('DELETE FROM chats').bind()); // + chat_messages + workspace_tasks

// src/core/apiEngine.ts:1595 & 1669:
storageHealthy = await withMutationLock(() => persistence.ping!());

// src/core/db/nodeDbAdapter.ts:236 & 242:
all: async () => runQuery(rawSql, boundParams, false),
...
get: async () => {
  const rows = await runQuery(rawSql, boundParams, false);
```
- **Impact:** Every single minor write on Cloudflare D1 wipes and reinserts all rows across 5 tables; non-D1 SQLite/Postgres wipes and reinserts all `config_history` rows on every save. Health checks queue behind `withMutationLock()`, delaying/failing uptime checks during slow mutations. In `nodeDbAdapter.ts`, `.all()`/`.get()` ignore an active transaction client (`useTxClient = false`). Both Neon HTTP connectors (`nodeDbAdapter.ts` and `edgeDbAdapter.ts`) lack request timeouts (`AbortController`), and KV writes overwrite the whole snapshot without version/optimistic checks.
- **Fix Direction:** Run `persistence.ping()` outside `withMutationLock()`, pass `useTxClient` consistently inside open transactions, optimize differential upserts/prunes on D1 & `config_history`, and apply fetch timeouts on Neon HTTP queries.

---

#### `BUG-10` [MEDIUM] — Admin V2 Missing `ErrorBoundary`, Cloudflare Iframe Block (`SAMEORIGIN`), `>500 kB` Admin Bundle Warning, Placeholder Branding & Express Prod Static Config
- **Files:** `admin/src/main.tsx:6-10` · `public/_headers:5` · `admin/vite.config.ts:16-19` · `admin/package.json:2` · `admin/wrangler.toml:1` · `admin/index.html:6` · `server.ts:253-273` · `package.json:14`
- **Verbatim Evidence (`npm run build:admin` output & `public/_headers:5`):**
```text
dist/assets/index-C8dhu0DQ.js   510.49 kB │ gzip: 148.49 kB
[plugin builtin:vite-reporter] (!) Some chunks are larger than 500 kB after minification.
```
```text
# public/_headers:5
/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
```
- **Impact:** Runtime component exceptions in `admin/` crash to a blank screen without an `ErrorBoundary`; Cloudflare Pages blocks standalone Admin V2 `LivePreviewPane` embedding out-of-the-box due to `X-Frame-Options: SAMEORIGIN`; `admin/` emits a `510.49 kB` chunk warning; placeholder names (`test-project-admin` / `Test-project`) remain across `admin/` configs; and production Node start runs `tsx server.ts` directly without mounting built `admin/dist/` when single-host deployment is desired.
- **Fix Direction:** Wrap `admin/src/main.tsx` in a shared/local `ErrorBoundary`, split React/Lucide vendor chunks in `admin/vite.config.ts`, align branding, document/toggle frame CSP policy cleanly, and optionally support opt-in admin static serving/compiled start target.

---

#### `BUG-11` [MEDIUM] — Public App Defects: `ChatListItem` Online Indicator Bug, Timed Popup Trigger Bypass, Support -> WindowsLight One-Way Navigation & Instagram Subtitle Mismatch
- **Files:** `src/components/entryPages/ChatsPage/sections/ChatListItem.tsx:25` · `src/App.tsx:553-560` · `src/pages/trg/SupportPage/Page.tsx:86-94` · `src/pages/trg/windowsLight/Page.tsx:125-129` · `src/pages/entry/InstagramEntryPage/Page.tsx:308-310`
- **Verbatim Proof:**
```tsx
// ChatListItem.tsx:25 (uses isUnread instead of chat.isActive!):
<Avatar src={chat.avatar} fallbackSrc={chat.fallbackAvatar} alt={chat.name} size="md" isOnline={chat.isUnread} />

// src/App.tsx:553-560 (ignores triggerTargetMap for timed popup accept!):
onAcceptTimedEntryPopup={() => {
  hasAutoRoutedRef.current = true;
  dispatch({
    type: 'SET_TRG_PAGE',
    trgPageId: appConfig.routing.activeTrgPageId,
  });
  dispatch({ type: 'SET_VIEW', view: 'support' });
}}

// InstagramEntryPage/Page.tsx:308-310 (header lines 258-260 check activeChat.isActive, hero hardcodes inactiveSubtitle!):
<p className="text-xs text-neutral-500">
  {pageConfig.thread.inactiveSubtitle} · {threadItems.length} messages
</p>
```
- **Impact:** Messenger chat rows display the green online dot for unread chats rather than active/online contacts; accepting the timed `ChatsEntryPopup` ignores trigger mapping rules (`'manual'` / `'instagram-support'`); clicking `"DemoDesk Light"` inside `SupportPage` navigates to `WindowsLightPage` with no switcher to return to `SupportPage`; and active Instagram threads display `inactiveSubtitle` in the centered thread intro header.
- **Fix Direction:** Bind `isOnline={chat.isActive}` in `ChatListItem.tsx`, route timed accept through `resolveTargetByTrigger` (preserving configured trigger rules), add target switching or clean return path where appropriate, and mirror `activeChat.isActive` in Instagram's hero subtitle.

---

#### `BUG-12` [MEDIUM] — `/manage/` Session Editor Parity & Export Limitations
- **Files:** `manage/app.js:355-375, 397-412, 447-584, 812-828` · `manage/zip.js:212`
- **Verbatim Proof (`manage/app.js:397-403` & `manage/zip.js:212`):**
```js
  const tracked = [
    'src/generated/pages.manifest.gen.ts',
    'src/generated/pages.ui.gen.ts',
    'src/App.Config.ts',
    'src/core/db/schema.ts',
  ];
...
  lfhView.setUint16(8, 0, true); // STORE
```
- **Impact:** `/manage/` Page Detail modal cannot edit `meta` (`title`, `label`, `category`, `providerName`, `description`), `routeIds`, or asset lists (`config`-only); `configTableBody` marks `src/App.Config.ts` & `src/core/db/schema.ts` as synced/tracked even though `/manage/` never edits them; exported ZIPs use uncompressed `STORE` (`method 0`); and `loadLiveDevRuntimeStatus()` only performs a passive health/config ping when zero folder is imported.
- **Fix Direction:** Expand `/manage/` modal/UI truthfulness (editing `meta` cleanly, accurate tracked-file badges, and clearer ZIP/runtime feedback).

---

### Low Severity Bugs (`BUG-13` .. `BUG-14`)

#### `BUG-13` [LOW] — Missing `ETag`/`304` on Chat Endpoints, Masked Boot Hydration Error, Admin Initial Chat ID Mismatch & Missing Chat Create/Delete
- **Files:** `src/core/apiEngine.ts:954-960, 1126-1129` · `src/App.tsx:175-184` · `admin/src/App.tsx:105, 190-192`
- **Verbatim Proof (`src/App.tsx:175-184` & `admin/src/App.tsx:105`):**
```tsx
      const firstHydrationError = !configRes.ok
        ? configRes.status === 401 ? '...' : configRes.error
        : !chatsRes.ok
          ? chatsRes.status === 401 ? '...' : chatsRes.error
          : null;

// admin/src/App.tsx:105:
const [selectedChatId, setSelectedChatId] = useState(1);
```
- **Impact:** Unlike `GET /api/config`, `/api/chats` and `/api/chats/:id/messages` never emit `ETag` or handle `If-None-Match` (`304`); if both `/api/config` and `/api/chats` fail on boot, `chatsRes.error` is silently hidden behind `configRes.error`; Admin defaults `selectedChatId` to `1` instead of `snap.config.site.defaultChatId` (`4`); and `/api/admin/chats` only supports renaming/patching existing chats (no Create/Delete chat routes).
- **Fix Direction:** Add ETag support to chat read endpoints, combine distinct boot errors when both fail, initialize Admin `selectedChatId` from `snap.config.site.defaultChatId`, and optionally evaluate chat create/delete completeness if required.

---

#### `BUG-14` [LOW] — Hardcoded `EntryPopup` Description Template & Static Boot `CHAT_LIST` URL Validation
- **Files:** `src/runner/entryPopup.tsx:50` · `src/App.tsx:62-65, 156-158`
- **Verbatim Proof (`src/runner/entryPopup.tsx:49-50`):**
```ts
    title: `Continue to ${trgMeta.title}`,
    description: `Triggered from ${providerMeta.providerName}. Review help topics in ${trgMeta.category}.`,
```
- **Impact:** `EntryPopup` always says `"Review help topics in ..."` even when redirecting to non-help target pages (such as `DemoDesk Light`), and `initialUrlOverridesRef` validates `?chat=<id>` strictly against compile-time `CHAT_LIST`, dropping any dynamically inserted DB chat IDs during initial boot.
- **Fix Direction:** Support manifest/config-driven description text on `EntryPopup` (or neutral wording by target kind), and re-validate pending `?chat=` query param against `hydratedChats` after `/api/chats` resolves.

---

## Section 5 — High-Level Recommended Phased Fix Structure

| Phase | Proposed Scope Focus | Target Findings |
| :--- | :--- | :--- |
| **Phase 01** | Core Config, Profile Hydration & Public/Popup Routing Integrity | `BUG-01`, `BUG-03`, `BUG-04`, `BUG-11`, `BUG-14` |
| **Phase 02** | Admin V2 Form Stability, LiveData Concurrency & UI Hardening | `BUG-02`, `BUG-07`, `BUG-08`, `BUG-10` (Admin), `BUG-13` (Admin `selectedChatId`) |
| **Phase 03** | Backend Security, Edge Adapters & DB Query/Cache Optimization | `BUG-05`, `BUG-09`, `BUG-10` (CF/Express), `BUG-13` (`ETag` / boot errors) |
| **Phase 04** | Modular Page Decoupling, `/manage/` Parity & Docs/Metadata Sync | `BUG-06`, `BUG-12`, `DOC-01`..`DOC-08` |
