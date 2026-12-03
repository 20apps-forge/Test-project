# 010 — Full-Codebase Source-Verified Forensic Audit Report

**Audit Date:** `2026-12-04`  
**Audit Method:** Direct Source-Code Inspection Only (`src/`, `server.ts`, `functions/api/`, `scripts/`, `manage/`, `vite.config.ts`) — zero reliance on prior markdown claims.  
**Purpose:** Identify all actually working features, demo-only/simulated UI controls, backend/core mismatches, and production-blocking bugs with exact file paths, line references, and verbatim code block proofs before planning any fixes.

---

## 1. Executive Summary

- **Total Verified Findings:** **`15` Findings** (`5` Demo-Only / Simulated Features `DEMO-01`–`DEMO-05` + `10` Real Code/Runtime/Backend Bugs & Gaps `BUG-01`–`BUG-10`).
- **Real & Actually Working Core:**
  - Dual-runtime `/api/*` (`src/core/apiEngine.ts`, `server.ts`, `functions/api/[[path]].ts`) with `GET`/`HEAD /api/health` (`persistence.ping()`), `GET`/`PATCH /api/config`, `GET /api/chats`, `POST /api/chats/profiles`, `GET`/`POST /api/chats/:id/messages`, `PATCH /api/chats/:id/{read,mute}`, `GET`/`POST /api/workspace/tasks`, and `PATCH`/`DELETE /api/workspace/tasks/:id`.
  - Multi-DB `db0` SQL persistence (`src/core/db/sqlStateStore.ts`, `nodeDbAdapter.ts`, `edgeDbAdapter.ts`, `kvStateStore.ts`).
  - `WorkspacePage` task CRUD + runtime config persistence, `SupportPage` ticket submission, `ChatsPage` / `InstagramEntryPage` messaging/search/filter/read/mute, URL history sync (`?view=&entry=&trg=&chat=`), and `manage/` offline session editor.

---

## 2. Demo-Only / Simulated / Non-Functional Features (`DEMO-01` – `DEMO-05`)

### `DEMO-01` — Voice & Video Call Buttons Only Send Plain Text Messages
- **Files:**
  - `src/components/entryPages/ChatsPage/sections/ChatArea.tsx` (lines 142–158)
  - `src/entryPages/InstagramEntryPage.tsx` (lines 318–332)
- **Proof:**
```tsx
// src/components/entryPages/ChatsPage/sections/ChatArea.tsx
aria-label="Start a voice call"
onClick={() => onSendMessage('📞 Started a voice call')}
...
aria-label="Start a video call"
onClick={() => onSendMessage('📹 Started a video call')}
```
- **Reality:** No WebRTC, signaling, audio/video stream, or call state exists anywhere in the project.

### `DEMO-02` — Composer Media, Voice Clip, Sticker, GIF & Emoji Buttons Only Append Literal Text
- **Files:**
  - `src/components/entryPages/ChatsPage/sections/ChatComposer.tsx` (lines 46–124)
  - `src/entryPages/InstagramEntryPage.tsx` (lines 113–120)
- **Proof:**
```tsx
// src/components/entryPages/ChatsPage/sections/ChatComposer.tsx
onClick={() => appendDraftToken('[🎤 Voice clip]')}
...
onClick={() => appendDraftToken('[📷 Photo]')}
...
onClick={() => appendDraftToken('[✨ Sticker]')}
...
onClick={() => appendDraftToken('[🎬 GIF]')}
...
onClick={() => appendDraftToken('😊')}
```
- **Reality:** No file picker, binary media upload endpoint, attachment storage, or sticker/GIF drawer exists.

### `DEMO-03` — `TopNav` Center Navigation Tabs (`Video`, `Friends`, `Marketplace`, `Gaming`) Do Not Switch Views
- **Files:**
  - `src/components/entryPages/ChatsPage/layout/TopNav.tsx` (lines 8–19)
  - `src/App.tsx` (lines 650–830)
- **Proof:**
```tsx
// src/components/entryPages/ChatsPage/layout/TopNav.tsx
const NAV_TABS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'tv', label: 'Video', icon: Tv },
  { id: 'users', label: 'Friends', icon: Users },
  { id: 'store', label: 'Marketplace', icon: Store },
  { id: 'gaming', label: 'Gaming', icon: Gamepad2 },
];
```
- **Reality:** Clicking any tab dispatches `SET_TOP_TAB`, which updates the active blue underline only; `src/App.tsx` never reads `state.activeTopTab` when rendering `EntryPageRenderer`.

### `DEMO-04` — `WindowsLightPage` (`DemoDesk`) Is a Static Lorem-Ipsum Mockup
- **File:** `src/trgpages/windowsLight.tsx` (lines 68–133) & `src/App.tsx` (lines 740–745)
- **Proof:**
```tsx
// src/App.tsx
onWindowsLightDecision={(decision) => {
  void handleAddTask(
    `[Windows Light] User ${decision === 'allow' ? 'confirmed' : 'declined'} notice prompt`,
    activeChat?.id
  );
}}
```
- **Reality:** Renders static Lorem Ipsum popups/notices and logs Confirm/Decline as a workspace task string.

### `DEMO-05` — `SupportPage` Help Topics Have No Dedicated Article/Detail View
- **File:** `src/trgCore/trgRouting.ts` & `src/trgpages/SupportPage.tsx`
- **Reality:** `TRG_PAGE_REGISTRY` lists static `topics` summaries only; there is no interactive knowledge-base detail route.

---

## 3. Production Bugs, Backend Mismatches & Runtime Gaps (`BUG-01` – `BUG-10`)

### `BUG-01` (CRITICAL) — `InstagramEntryPage` Ignores `disableAutoPopup`, Causing Timer Collision With `autoTrgRouting`
- **Files:** `src/runner/entryRouting.tsx` vs `src/entryPages/InstagramEntryPage.tsx` (lines 20–97)
- **Proof:**
```tsx
// src/entryPages/InstagramEntryPage.tsx
export interface InstagramEntryPageProps {
  ...
  popupConfig?: PopupConfig;
  // MISSING: disableAutoPopup?: boolean;
}
...
useEffect(() => {
  if (!popupConfig.enabled || !popupConfig.autoShowOnEntry) {
    setIsTimedPopupOpen(false);
    return;
  }
```
- **Impact:** Unlike `ChatsPage.tsx` (which checks `disableAutoPopup`), `InstagramEntryPage` still opens `InstagramEntryPopup` even when `appConfig.routing.autoTrgRouting === true`, colliding with `App.tsx`'s `autoTrgRouting` timer.

### `BUG-02` (CRITICAL) — `SupportPage.tsx` `PAGE_ICON` Hardcodes 4 Route Keys (Runtime Crash on New Target Pages)
- **File:** `src/trgpages/SupportPage.tsx` (lines 39–55)
- **Proof:**
```tsx
const PAGE_ICON: Record<TrgPageId, typeof LifeBuoy> = {
  'support-help': LifeBuoy,
  'support-privacy': ShieldCheck,
  'support-account': Wrench,
  'windows-light': Monitor,
};
...
const Icon = PAGE_ICON[targetRouteMeta.id];
```
- **Impact:** If any new target page is installed via `src/pages/trg/` and renders `SupportPage` or switches routes, `PAGE_ICON[targetRouteMeta.id]` evaluates to `undefined`, throwing a React render error (`<Icon />`). Needs `PAGE_ICON[targetRouteMeta.id] ?? LifeBuoy`.

### `BUG-03` (HIGH) — `sqlStateStore.ts` `writeSnapshotWithD1Batch()` Does Not Reconcile Stale `page_configs` Rows on Cloudflare D1
- **File:** `src/core/db/sqlStateStore.ts` (lines 530–555 vs lines 430–438)
- **Proof:**
  - `executeSnapshotStatements()` (Node SQLite/Postgres/Neon) runs `DELETE FROM page_configs WHERE page_id NOT IN (...)`.
  - `writeSnapshotWithD1Batch()` (Cloudflare D1) only executes `INSERT INTO page_configs ... ON CONFLICT(page_id) DO UPDATE` and never deletes removed `page_id` rows from D1.

### `BUG-04` (HIGH) — `src/App.tsx` Line 660 Unsafe Access & `TopNav` Hidden on `WorkspacePage`
- **File:** `src/App.tsx` (lines 650–661)
- **Proof:**
```tsx
const showChatsTopNav =
  state.activeView === 'chats' &&
  state.activeEntryPageId === ENTRY_PAGE_IDS.chats;
...
config={appConfig.pages[ENTRY_PAGE_IDS.chats].topNav}
```
- **Impact:** If `facebook-messenger` is removed via Page Manager, `appConfig.pages[ENTRY_PAGE_IDS.chats]` can be `undefined` (needs optional chaining `?.topNav`). Also `readUrlRoutingOverrides()` (lines 88–95) validates `?chat=` against static `CHAT_LIST` rather than dynamic `state.chats`.

### `BUG-05` (HIGH) — `apiClient.ts` `ApiHealthInfo` Omits `storageHealthy` Returned by `apiEngine.ts`
- **Files:** `src/core/apiEngine.ts` (line 953) vs `src/core/apiClient.ts` (lines 93–145)
- **Proof:**
```ts
// src/core/apiEngine.ts
return respondJson({
  ok: storageHealthy,
  service: 'messenger-clone-api',
  runtime: options.runtimeLabel ?? 'web-standard',
  storageMode: resolvedStorageMode,
  storageHealthy,
  timestamp: new Date().toISOString(),
}, status);

// src/core/apiClient.ts
export interface ApiHealthInfo {
  ok: boolean;
  service: string;
  runtime: string;
  storageMode?: string;
  timestamp: string;
  // MISSING: storageHealthy?: boolean;
}
```
- **Impact:** `WorkspacePage` runtime health telemetry cannot distinguish an HTTP failure from an unhealthy storage backend (`storageHealthy: false` with `503`).

### `BUG-06` (HIGH) — Cloudflare Workers Multi-Isolate State Staleness & Non-Atomic IDs (`apiEngine.ts`)
- **File:** `src/core/apiEngine.ts` (lines 351, 608–610, 745)
- **Proof:**
```ts
// src/core/apiEngine.ts
if (hasHydratedFromPersistence && !force) return;
...
const nextId = existing.reduce((max, item) => Math.max(max, item.id), 0) + 1;
```
- **Impact:** On Cloudflare Pages Functions, `hasHydratedFromPersistence` caches the full DB snapshot in isolate memory; concurrent requests hitting different edge isolates can overwrite each other's messages/tasks or generate colliding `nextId`s.

### `BUG-07` (MEDIUM) — `GET /api/*` Endpoints Are Unauthenticated Even When `API_AUTH_TOKEN` Is Configured
- **File:** `src/core/apiEngine.ts` (lines 959–979)
- **Proof:**
```ts
const isMutatingRequest = method !== 'GET' && method !== 'HEAD';
if (isMutatingRequest) {
  if (expectedAuthToken) {
    // Auth checked ONLY for mutating requests!
```
- **Impact:** `GET /api/config`, `GET /api/chats`, `GET /api/chats/:id/messages`, and `GET /api/workspace/tasks` remain publicly readable without a token even when `API_AUTH_TOKEN` is set (and the UI `WorkspacePage` has no input to set `setApiAuthToken()`).

### `BUG-08` (MEDIUM) — `apiEngine.ts` Rate Limiter Map Grows Unboundedly Without Pruning Expired Keys
- **File:** `src/core/apiEngine.ts` (`rateLimitMap` in long-lived Express VPS processes)
- **Impact:** In long-running `server.ts` deployments, unique client IPs remain in memory until those exact IPs send another request.

### `BUG-09` (MEDIUM) — `src/pages/{entry,trg}/<Page>/Page.tsx` Still Re-Exports Legacy Folders
- **Files:** `src/pages/{entry,trg}/*/Page.tsx`, `src/entryPages/*.tsx`, `src/trgpages/*.tsx`
- **Proof:**
```tsx
// src/pages/entry/ChatsPage/Page.tsx
export { ChatsPage, type ChatsPageProps } from '../../../entryPages/ChatsPage';
```
- **Impact:** Copying a `src/pages/entry/ChatsPage/` folder into another project is not yet 100% standalone because `ChatsPage.tsx` still imports from `src/components/entryPages/ChatsPage/` and `src/globalAsset/`.

### `BUG-10` (LOW/MEDIUM) — `WorkspacePage` & `manage/` Missing Direct Dev Disk Sync & `tsconfig` Runtime Verification
- **Files:** `manage/app.js`, `src/entryPages/WorkspacePage.tsx`
- **Proof:** `manage/app.js` edits files in-memory and exports a `.zip` (requires manual unzip + `npm run pages:sync`), and no live local `npm run lint && npm test && npm run cf:build` execution has been run inside this Gitea-only remote session yet.
