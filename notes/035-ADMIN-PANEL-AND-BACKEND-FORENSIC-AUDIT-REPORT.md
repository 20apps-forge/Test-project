# 035 — Admin Panel (`admin/` UI + `/api/admin/*` Backend) & Full-Project Forensic Audit Report

> **Audit Scope Lock:** Strictly **Report Only** (`zero` runtime source, documentation, or config edits). Scoped around the **Admin Control Center V2 (`admin/src/` UI + state)** and **Admin Backend (`/api/admin/*` routes, `src/core/apiEngine.ts`, `src/App.Config.ts`, SQL/Edge/Node persistence adapters, `server.ts`, `vite.config.ts`)**, plus **Admin Docs/`MEMORY.md` Drift** and a **Full-Project Feature Reality Audit (Real vs. Demo/Static)**.
> **Evidence Policy:** Every finding, file path, line number, code excerpt, HTTP response, test result, and Playwright measurement below was verified directly from source files and live execution in this workspace (`http://localhost:3000`).

---

## 1. Live Baseline Verification Snapshot

| Check | Command / Target | Verified Result |
| :--- | :--- | :--- |
| Automated Test Suite | `npm test` (`tsx --test`) | **`148 / 148` PASS**, `0` failures (`11,276ms`) |
| TypeScript Typecheck (`app`, `functions`, `admin`) | `npm run lint` (`tsc --noEmit`) | **`0` errors** across all 3 projects |
| Live Admin HTTP `GET /api/admin/health` | `curl -sS http://localhost:3000/api/admin/health` | `HTTP 200` `{"ok":true,"service":"messenger-clone-api","runtime":"express-node","storageMode":"memory","storageHealthy":true,"timestamp":"..."}` |
| Live Admin HTTP `GET /api/admin/config` | `curl -sS http://localhost:3000/api/admin/config` | **`HTTP 404`** `{"error":"API route not found","code":"NOT_FOUND"}` |
| Live Dev Vite `/admin/assets/missing.js` | `curl -sS -I http://localhost:3000/admin/assets/missing.js` | **`HTTP/1.1 200 OK`** (serves HTML SPA fallback instead of `404`) |
| Live Chromium `/admin/` (`1440x900` & `390x844`) | `playwright-cli` interactive probe + screenshots | **Console Errors: `0`**, **Console Warnings: `0`**, **Mobile `390px` Horizontal Overflow: `0px`**, but verified `ADMIN-UI-01`, `ADMIN-UI-02`, `ADMIN-UI-03`, and `ADMIN-UI-04` live |

---

## 2. Executive Summary of Findings

- **Total Verified Findings:** **`19`** (`7` Admin UI/Client State + `7` Admin Backend/Persistence/Server + `5` Docs/`MEMORY.md` Mismatches)
  - **High Severity (`1`):** `ADMIN-UI-01` (Cross-section unsaved config edits silently discarded on `Save Changes`)
  - **Medium Severity (`10`):** `ADMIN-UI-02`, `ADMIN-UI-03`, `ADMIN-UI-04`, `ADMIN-UI-05`, `ADMIN-BE-01`, `ADMIN-BE-02`, `ADMIN-BE-03`, `ADMIN-BE-07`, plus critical doc mismatches `ADOC-01`, `ADOC-04`
  - **Low / Defense-in-Depth (`8`):** `ADMIN-UI-06`, `ADMIN-UI-07`, `ADMIN-BE-04`, `ADMIN-BE-05`, `ADMIN-BE-06`, `ADOC-02`, `ADOC-03`, `ADOC-05`
- **Overall Assessment:** Core Admin authentication, fail-closed production guards, constant-time token comparison, streaming `100KB` body caps, `SQL`/`D1+R2`/`Neon`/`KV`/`R2` persistence, and React/Tailwind V2 compact theming work cleanly with zero console errors. However, **cross-section state safety, Live Preview desktop fidelity, client/server config sync on reset/rollback, `GET /api/admin/config`, no-op history pollution, and documentation drift** should be resolved before production handoff.

---

## 3. Admin Panel UI & Client State Findings (`ADMIN-UI-01` – `ADMIN-UI-07`)

### `ADMIN-UI-01` [HIGH] — Cross-Section Unsaved Edits Silently Discarded on Section Switch + Overwritten on Save
- **Files & Lines:** `admin/src/App.tsx:366-378, 554, 581-586, 621-655`
- **Exact Code Proof:**
```tsx
// admin/src/App.tsx:581-586
onSelectSection={(sec) => {
  setActiveSection(sec);
  setInvalidJsonPaths([]);
  setAlert(null);
  setMobileNavOpen(false);
}}

// admin/src/App.tsx:621-631
onClick={() => {
  if (activeSection.startsWith('page:')) {
    const pageId = activeSection.slice(5);
    const pageObj = draftConfig?.pages?.[pageId] || {};
    void handleSaveConfigPatch({ pages: { [pageId]: pageObj } });
  } else if (activeSection === 'messaging') {
    void handleSaveConfigPatch({
      site: { defaultChatId: draftConfig?.site?.defaultChatId },
      profiles: draftConfig?.profiles || {},
    });
```
```tsx
// admin/src/App.tsx:367-374
const cleanPatch = sanitizeConfigPatchForApi(patch);
const res = await saveConfigPatch(apiBaseUrl, authToken, cleanPatch);
setDraftConfig(deepClone(res.config));
...
setDirty(false);
```
- **What Happens & Live Verification:**
  1. Editing `App Name` in `Global App Config` sets `dirty = true` on `draftConfig`.
  2. Switching to `Chat & Profile Defaults` via Sidebar clears `invalidJsonPaths` & `alert` with zero unsaved-changes guard.
  3. Clicking `Save Changes` only PATCHes the currently active section (`site.defaultChatId` & `profiles`), and the response replaces `draftConfig` (`setDraftConfig(deepClone(res.config))`) and clears `dirty = false` (`L374`), **silently wiping unsaved edits from previously visited sections**.
  4. **Playwright Probe Output:** `{"origAppName":"Messenger Clone","unsavedVisible":true,"afterSaveAppName":"Messenger Clone"}` — `"TEMP-UNSAVED-NAME"` entered in `Global App Config` disappeared silently after saving in `Chat & Profile Defaults`.
  5. Additionally, `dirty` does not cover local drafts in `JsonInspectorSection.rawText`, `LiveDataSection.chatNames`, or `LiveDataSection.taskDrafts`, and there is no `beforeunload` warning when `dirty === true`.

---

### `ADMIN-UI-02` [MEDIUM] — `JsonInspectorSection` Lacks Inline Syntax Feedback, Dirty Sync & Diff Guard
- **Files & Lines:** `admin/src/components/JsonInspectorSection.tsx:18-78`
- **Exact Code Proof:**
```tsx
// admin/src/components/JsonInspectorSection.tsx:22-52, 72-78
  useEffect(() => {
    setRawText(draftConfig ? JSON.stringify(draftConfig, null, 2) : '{}');
  }, [draftConfig]);
...
  const handleApply = async () => {
    ...
    const { schemaVersion: _v, ...patch } = parsed as Record<string, unknown>;
    await onApplyJson(patch);
  };
...
      <Textarea
        aria-label="Raw Config JSON"
        rows={18}
        value={rawText}
        onChange={(e) => setRawText(e.target.value)}
        className="min-h-96 font-mono"
      />
```
- **What Happens & Live Verification:**
  - Typing invalid JSON (`"{ invalid json"`) sets **no** `invalid`/`aria-invalid` attribute (`Playwright output: "jsonInvalidAttr": null`), shows no inline syntax error message, and triggers no `TopBar` `Unsaved` badge (`dirty` remains `false`).
  - Clicking `Apply & Save JSON` submits the entire config payload even when zero keys were modified (triggering `ADMIN-BE-03` no-op history pollution).

---

### `ADMIN-UI-03` [MEDIUM] — `ConfigSection` Out-of-Range Numbers, Draft Mapping Silent Drop & Enum Fallback Gap
- **Files & Lines:** `admin/src/components/ConfigSection.tsx:188-192, 221-236, 248-285, 407-413`
- **Exact Code Proof:**
```tsx
// admin/src/components/ConfigSection.tsx:188-192 (Draft row silently skipped)
for (const row of nextRows) {
  const trimmedKey = row.key.trim();
  if (row.isDraft && !trimmedKey) {
    continue;
  }

// admin/src/components/ConfigSection.tsx:221-235 (No fallback option for unknown value)
if (enumOpts) {
  return (
    <Select compact aria-label={formatConfigLabel(leafKey)} value={String(value ?? '')} ...>
      {enumOpts.map((opt) => (
        <option key={opt} value={opt}>{opt}</option>
      ))}
    </Select>
  );
}

// admin/src/components/ConfigSection.tsx:258-269 (Only Number.isFinite checked, no range guard)
if (raw.trim() === '' || !Number.isFinite(Number(raw))) {
  setNumErr(true); ...
  return;
}
const num = Number(raw);
setNumErr(false);
```
- **What Happens & Live Verification:**
  - Entering `10` for `apiTimeoutMs` (backend requires `500..60000` in `src/App.Config.ts:944`) or `-5` for `autoShowDelayMs` (`0..120000`) marks `aria-invalid="false"` (`Playwright output: "clientInvalidTimeout10": "false"`) and fails only upon server `PATCH`.
  - Clicking `Add Mapping` appends a `isDraft: true` row (`L412`); if the operator hits `Save Changes` without entering a key, `commitMapRows` skips it without warning.
  - Unlike `rowTargetOptions` (`L326-329`), `enumOpts` `<Select>` lacks a fallback `<option>` if persisted config holds a non-standard/legacy string.

---

### `ADMIN-UI-04` [MEDIUM] — `LivePreviewPane` "Desktop 1440px" Mode Actually Renders at `~635px` Narrow Width
- **Files & Lines:** `admin/src/components/LivePreviewPane.tsx:33-42, 86-97`
- **Exact Code Proof:**
```tsx
// admin/src/components/LivePreviewPane.tsx:36, 86-96
className="flex h-[620px] w-full shrink-0 flex-col border-t border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] xl:sticky xl:top-11 xl:h-[calc(100vh-2.75rem)] xl:w-[46%] xl:min-w-[360px] xl:max-w-[680px] xl:border-t-0 xl:border-l"
...
<div
  className={`h-full min-h-[520px] overflow-hidden border border-[var(--ui-border)] bg-white transition-all ${
    viewport === 'mobile' ? 'w-[390px] max-w-full' : 'w-full max-w-[1440px]'
  }`}
>
  <iframe src={previewUrl} title="Public App Live Preview" ... />
```
- **What Happens & Live Verification:**
  - Badge reads `1440px` and active button reads `Desktop 1440px`, yet the iframe container uses `w-full max-w-[1440px]` inside an aside capped at `xl:w-[46%] xl:max-w-[680px]`.
  - **Playwright + Screenshot Proof (`1440x900` desktop):** `{"paneWidth":662,"iframeWidth":635}` — `.playwright-cli/admin-audit-preview-desktop.png` confirms the embedded Public Messenger renders in its single-column compact mobile/narrow breakpoint (hiding `ChatArea` and `ChatInfoPanel`) instead of a `1440px` desktop 3-column layout.

---

### `ADMIN-UI-05` [MEDIUM] — `LiveDataSection` Silent Invalid Seed Coercion, Missing Unsaved Row Cues & Empty-Select Guard
- **Files & Lines:** `admin/src/components/LiveDataSection.tsx:220-230, 381-474, 486-515, 682-796`
- **Exact Code Proof:**
```tsx
// admin/src/components/LiveDataSection.tsx:220-229
const trimmedSeed = profileSeed.trim();
const parsedSeed = trimmedSeed ? Number(trimmedSeed) : undefined;
await onApplyProfiles({
  mode: profileMode,
  scope: profileScope,
  seed:
    parsedSeed !== undefined && Number.isSafeInteger(parsedSeed)
      ? parsedSeed
      : undefined,
});
```
- **Observed Issues:**
  1. Entering a non-integer seed (e.g. `1.5`) or out-of-range integer in `Seed (optional)` silently sends `seed: undefined` instead of raising an inline or toast validation error via `onValidationError`.
  2. In `Messages` tab (`L487-513`), when `chats` is empty, `<Select>` has no placeholder option and `Send Message` remains enabled (clicking submits against missing `selectedChatId` -> `404 CHAT_NOT_FOUND`).
  3. Edited chat names (`chatNames[chat.id]`) and task drafts (`taskDrafts[task.id]`) display zero visual modified indicator, and `Save` renders `variant="primary"` even when unchanged. Also, UI only supports creating outgoing `sender: 'me'` text messages (`onSendMessage(selectedChatId, msgText.trim())`).

---

### `ADMIN-UI-06` [LOW] — Incomplete `401`/`403`/`503` Re-Auth Handling & Silent `fetchConfigHistory` Error Swallowing
- **Files & Lines:** `admin/src/App.tsx:269, 300-443, 753-880` and `admin/src/api.ts:243-257`
- **Exact Code Proof:**
```ts
// admin/src/api.ts:243-257
export async function fetchConfigHistory(
  apiBaseUrl: string,
  authToken: string
): Promise<ConfigHistoryEntry[] | null> {
  try {
    const res = await apiFetch<{ history?: ConfigHistoryEntry[] }>(...);
    return Array.isArray(res.history) ? res.history : null;
  } catch {
    return null;
  }
}
```
- **Observed Issues:**
  - Only initial session restore (`App.tsx:269`) clears stale `sessionStorage` on `401`/`403`; subsequent `Refresh`, `Reset`, `Rollback`, or `LiveDataSection` `401`/`403` errors keep the user stuck inside an expired session shell without clearing `admin-v2-session`.
  - If `/api/admin/config/history` fails after `Save Changes` or `Reset Defaults` (`App.tsx:370-373, 402-405`), `fetchConfigHistory()` catches and returns `null`, leaving `configHistory` silently out of sync.

---

### `ADMIN-UI-07` [LOW] — Dev Vite `/admin/assets/*` Serves `200 OK` HTML Fallback Instead of `404`
- **Files & Lines:** `vite.config.ts:180-188` vs. `server.ts:271-273`
- **Exact Code Proof:**
```ts
// vite.config.ts:180-183
const filePath =
  fs.existsSync(target) && fs.statSync(target).isFile()
    ? target
    : path.join(adminDistDir, 'index.html');
```
- **Live Proof:** `curl -sS -I http://localhost:3000/admin/assets/missing.js` returns `HTTP/1.1 200 OK` with `admin/dist/index.html`, unlike production Express (`server.ts:271-273`) which returns `404 Asset not found`. Missing/stale chunk URLs in dev fail silently as JS syntax errors (`Unexpected token '<'`) instead of a clear `404`.

---

## 4. Admin Backend, Validation, Persistence & Server Findings (`ADMIN-BE-01` – `ADMIN-BE-07`)

### `ADMIN-BE-01` [MEDIUM] — `GET /api/admin/config` Missing (`404 NOT_FOUND`) & Admin Reads Coupled to Public Routes
- **Files & Lines:** `src/core/apiEngine.ts:875-888, 1153-1162` and `admin/src/api.ts:213-229`
- **Exact Code Proof & Live HTTP Output:**
```ts
// src/core/apiEngine.ts:875-888
if (pathname === '/api/config') {
  if (method === 'GET') {
    return respondCachedJson({ config: appConfig }, 'cfg');
  }
  ...
}
if (method === 'PATCH' && pathname === '/api/admin/config') {
```
```ts
// admin/src/api.ts:215-228
apiFetch<AdminHealth>(apiBaseUrl, authToken, '/api/admin/health'),
apiFetch<AdminSchema>(apiBaseUrl, authToken, '/api/admin/schema'),
apiFetch<{ config: GlobalAppConfig }>(apiBaseUrl, authToken, '/api/config'),
...
apiFetch<...>(apiBaseUrl, authToken, '/api/chats'),
apiFetch<{ tasks?: AdminTask[] }>(apiBaseUrl, authToken, '/api/admin/tasks'),
```
- **Live Proof:** `GET /api/admin/config` -> `HTTP 404 {"error":"API route not found","code":"NOT_FOUND"}`.
- **Impact:** Admin Control Center V2 relies on public endpoints (`/api/config`, `/api/chats`) which emit `Cache-Control: public, max-age=0, must-revalidate` unless `REQUIRE_AUTH_FOR_READS=true`, and external Admin API consumers/docs referencing `GET /api/admin/config` fail with `404`.

---

### `ADMIN-BE-02` [MEDIUM] — `POST /api/admin/config/reset` & `/rollback` Desync `chats` & `profileConfig` (Plus `PATCH` UI Desync)
- **Files & Lines:** `src/core/apiEngine.ts:906-935, 941-1000` and `admin/src/App.tsx:368-374, 400-434`
- **Exact Code Proof:**
```ts
// src/core/apiEngine.ts:941-975 & 988-1000 (Never touches chats or profileConfig)
if (method === 'POST' && pathname === '/api/admin/config/rollback') {
  ...
  appConfig = resolveGlobalAppConfig(targetEntry.config, GLOBAL_APP_CONFIG);
  const persistErr = await persistState(corsHeaders);
  ...
  return respondJson({ config: appConfig, restoredFromId: targetEntry.id, history: configHistory });
}
if (method === 'POST' && pathname === '/api/admin/config/reset') {
  ...
  appConfig = resolveGlobalAppConfig({}, GLOBAL_APP_CONFIG);
  ...
  return respondJson({ config: appConfig });
}
```
- **Impact:**
  - `PATCH /api/admin/config` (`L906-924`) updates `chats` & `profileConfig` whenever `profiles` settings change and returns `{ config, chats, profileConfig }`.
  - Neither `POST /api/admin/config/rollback` nor `POST /api/admin/config/reset` restores or re-applies `chats`/`profileConfig` when `appConfig.profiles` reverts, leaving `chats` and `profileConfig` inconsistent with the restored config.
  - Furthermore, `admin/src/App.tsx:368-374` ignores `res.chats` and `res.profileConfig` returned by `PATCH /api/admin/config`, leaving `LiveDataSection` stale until manual `Refresh`.

---

### `ADMIN-BE-03` [MEDIUM] — No-Op `PATCH /api/admin/config` Pollutes `configHistory` & Rewrites Full Persistence Snapshot
- **Files & Lines:** `src/core/apiEngine.ts:888-935`
- **Exact Code Proof:**
```ts
// src/core/apiEngine.ts:895-905
const validation = validateAppConfigPatch(payload);
if (!validation.ok) {
  return respondError(400, validation.error, 'INVALID_APP_CONFIG');
}
const prevConfig = appConfig;
...
pushConfigHistory(prevConfig);
appConfig = resolveGlobalAppConfig(validation.patch, appConfig);
```
- **Live Proof:**
  - `curl -sS -X PATCH -H "Content-Type: application/json" -d "{}" http://localhost:3000/api/admin/config` returned `HTTP 200 OK`, and subsequent `GET /api/admin/config/history` showed a newly created `cfg-...` entry containing the exact same unchanged `config`.
  - Calling `Save Changes` without edits (or sending `{}`) pushes duplicate snapshots into the 10-slot `configHistory` buffer, evicting real historical snapshots, and rewrites all 7 SQL/KV/R2 tables unnecessarily.

---

### `ADMIN-BE-04` [LOW] — Silent Invalid `seed` Fallback in `POST /api/admin/chats/profiles` & Stale Missed-Call `lastMsg` on Rename
- **Files & Lines:** `src/core/apiEngine.ts:1085-1089, 1220-1221`
- **Exact Code Proof:**
```ts
// src/core/apiEngine.ts:1085-1089 (Rename leaves chat.lastMsg unchanged)
if (nextName !== undefined) chat.name = nextName;
// Compare L1135 on message delete:
// chat.lastMsg = `You missed a call from ${chat.name}.`;

// src/core/apiEngine.ts:1220-1221
const hasExplicitSeed =
  typeof body.seed === 'number' && Number.isFinite(body.seed);
```
- **Impact:**
  - Passing `"seed": "abc"` or `"seed": null` to `POST /api/admin/chats/profiles` is silently ignored and treated as unseeded random instead of `400 INVALID_SEED`.
  - Renaming a chat whose `isMissedCall === true` (e.g., chats `#2`, `#3`, `#4`) via `PATCH /api/admin/chats/:id` updates `chat.name` while `chat.lastMsg` continues to say `"You missed a call from <OldName>."`.

---

### `ADMIN-BE-05` [LOW] — Global `withMutationLock` Held Across External `fetchRandomUsers` Network I/O
- **Files & Lines:** `src/core/apiEngine.ts:627, 824, 914, 1226, 1855-1865`
- **What Happens:** `withMutationLock` (`mutationQueue`) wraps `executeBusinessRoute` for all mutating requests and unhydrated `GET` requests. Whenever `applyProfileTransform('auto', ...)` runs, it `await`s external `https://randomuser.me/api/...` (`<= 60000ms` via `apiTimeoutMs`) **inside the lock**, serializing and stalling unrelated Admin writes (task CRUD, chat flags, config updates) until upstream responds or times out.

---

### `ADMIN-BE-06` [LOW] — Missing Max Length Caps on Config String Fields in `validateAppConfigPatch`
- **Files & Lines:** `src/App.Config.ts:690-695, 778-791, 832-849, 988-995`
- **What Happens:** Chat names (`120`), task titles (`200`), task details (`2000`), and messages (`2000`) enforce explicit length bounds in `apiEngine.ts`, whereas `site.appName`, `popup.continueLabel`, `popup.cancelLabel`, `triggerTargetMap` keys, and page text section fields only validate `fieldValue.trim().length > 0` without max-length limits (bounded only by the `100KB` request payload limit).

---

### `ADMIN-BE-07` [MEDIUM] — Cross-Tab Optimistic Concurrency Gap (`expectedRev` Reset Before Write) & Production `/admin` Fallback
- **Files & Lines:** `functions/api/kvStateStore.ts:81-108`, `functions/api/r2StateStore.ts:110-141`, `src/core/apiEngine.ts:810`, `server.ts:253, 297-300`
- **Exact Code Proof:**
```ts
// src/core/apiEngine.ts:810
const syncErr = await syncFromPersistence(
  isMutatingRequest || Boolean(options.forceSyncOnRead),
  isMutatingRequest,
  corsHeaders
);

// server.ts:253, 297-300
if (enableAdminStatic && fs.existsSync(adminDistDir)) { ... }
...
app.get('*', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(distDir, 'index.html'));
});
```
- **Observed Issues:**
  1. `syncFromPersistence(true)` calls `persistence.load()` right before every mutating route, resetting `expectedRev = remoteRev` in `kvStateStore`/`r2StateStore`. Thus `_kvRev`/`_r2Rev` only protects concurrent isolate races within one save call — two Admin browser tabs editing stale copies of `GlobalAppConfig` still overwrite each other silently (last-writer-wins) because no client revision / `If-Match` check exists on `/api/admin/config`.
  2. On production Express (`NODE_ENV=production`) when `ENABLE_ADMIN_STATIC` is unset/false, requesting `/admin/` falls through to `app.get('*', ...)` and returns the **Public app's `dist/index.html` (`200 OK`)** instead of `404`.

---

## 5. Docs & `MEMORY.md` vs. Source Code Mismatches (`ADOC-01` – `ADOC-05`)

| ID | File & Line(s) | Documented Claim (Incorrect / Stale) | Verified Actual Source Code Behavior |
| :--- | :--- | :--- | :--- |
| **`ADOC-01`** | `MEMORY.md:63, 84-90` | `L63`: lists 5 SQL tables (`app_state`, `chats`, ...); `L84-85`: lists `POST /api/chats/profiles`, `/messages`, `/read`, `/mute`, `/api/workspace/tasks` as public routes; `L87`: claims `/api/admin/health` returns `configSource`; `L89`: claims `GET\|PATCH /api/admin/config`. | `migrations/0001_initial.sql` defines **7 tables** (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`, `config_history`); those public write/task paths return **`403 ADMIN_ONLY`** (`apiEngine.ts:879-885, 1164-1170, 1267-1276, 1419-1428`); `/api/admin/health` returns `{ ok, service, runtime, storageMode, storageHealthy, timestamp }`; `GET /api/admin/config` returns **`404`**. |
| **`ADOC-02`** | `project/architecture/server-and-api.md:36-37` | `L36`: claims `/api/admin/health` returns `runtimeLabel`, `configHistoryCount`; `L37`: claims `GET \| PATCH /api/admin/config`. | `apiEngine.ts:1830-1844` returns `runtime` (not `runtimeLabel`) and no `configHistoryCount`; `GET /api/admin/config` is **`404 NOT_FOUND`**. |
| **`ADOC-03`** | `docs/api/http-and-edge-api.md:42` | Claims `PATCH /api/admin/config` returns `200 { config: GlobalAppConfig }`. | `apiEngine.ts:934` actually returns `{ config, chats, profileConfig }`. |
| **`ADOC-04`** | `docs/reference/configuration.md:26-39, 57` | `L57`: says `Global App Config` -> `Shared Popup & Redirect Runner` has **`8` shared popup controls**; table (`L26-39`) omits `lockPopup`, `showIgnoreButton`, `allowEscapeClose`. | `admin/src/App.tsx:488-533` renders **`11` shared popup controls** (`enabled`, `continueLabel`, `cancelLabel`, `showTargetSelector`, `lockPopup`, `closeOnBackdropClick`, `backdropBlur`, `showCloseIcon`, `showIgnoreButton`, `allowEscapeClose`, `showOncePerSession`). |
| **`ADOC-05`** | `docs/guides/cloudflare-deployment.md:94-95` | Claims Admin V2 URL uses `localStorage` only and says tokens are `"held in memory only"`. | `admin/src/api.ts:14, 109-123` persists `{ apiBaseUrl, authToken }` across reloads in **`window.sessionStorage`** under `'admin-v2-session'` (already updated in `admin/CLOUDFLARE-DEPLOY.md:39`, stale in `docs/guides/cloudflare-deployment.md`). |

---

## 6. Full-Project Feature Reality Audit (Real vs. Intentional Demo/Static)

| Subsystem | Verified Implementation Status | Exact Evidence |
| :--- | :--- | :--- |
| **HTTP API Engine & Auth** (`src/core/apiEngine.ts`) | **100% Real** | Constant-time `API_AUTH_TOKEN`, fail-closed `/api/admin/*` (`503 ADMIN_AUTH_NOT_CONFIGURED`), per-IP rate limits (`429`), `100KB` streaming body limit (`413`), CORS allowlist, ETag/304. |
| **SQL & Edge Persistence** (`sqlStateStore.ts`, `nodeDbAdapter.ts`, `functions/api/*`) | **100% Real** | 7-table relational schema across SQLite (`node:sqlite`), PostgreSQL (`pg`), Neon HTTP, Cloudflare D1, Dual D1+R2 backup/recovery, standalone R2 (`_r2Rev`), KV (`_kvRev`), memory fallback. |
| **Admin Control Center V2** (`admin/src/*`) | **Real CRUD + Config Control** *(with `ADMIN-UI-*` bugs above)* | Persistent config editor, rollback history, JSON export/apply, live chat rename/flags, message send/delete, Admin task CRUD, USA Girls profile generator (`randomuser.me` + deterministic fallback), session restore, theme toggle. |
| **Public App Entry & Routing** (`src/App.tsx`, `src/runner/*`, `src/trgCore/*`) | **Real Config-Driven Routing** | Live `/api/config` & `/api/chats` hydration, entry switching (`ChatsPage` / `InstagramEntryPage`), target switching (`support-*` / `windows-light`), `autoTrgRouting` timer, `EntryPopup` + per-page `entryPopup`, `lockPopup` policy, `windowsLight` audio (`win.mp3`). |
| **Page Manager (`/manage/`)** (`manage/*`) | **Real Dev Tool** | In-browser `.zip`/folder import, schema-validated `page.manifest.json` editor, add/delete/codegen (`pages.manifest.gen.ts` + `pages.ui.gen.ts`), clean `.zip` export excluding dev/secret files. |
| **Public Messenger TopNav Tabs** (`TopNav.tsx:8-18, 83`) | **Intentional Demo/Static** | `Video`, `Friends`, `Marketplace`, `Gaming` marked `(Demo tab)`; notifications bell & profile click are local UI state only. |
| **Public Chat Threads & Info Panel** (`ChatArea.tsx`, `ChatInfoPanel.tsx`, `InstagramEntryPage/Page.tsx`) | **Intentional Read-Only Display** | Zero message input/send box; unread clear on click updates local React reducer only (`workspaceStore.ts`); `Customize chat` renders static `config.themeAccentText`. Public write routes intentionally return `403 ADMIN_ONLY`. |
| **Target Pages (`SupportPage`, `windowsLight`)** | **Intentional Config-Driven Mockup** | `SupportPage` renders static topic cards from `trgRouting.ts`; `windowsLight` renders simulated security/update popup mockups (driven by real persisted page config & audio assets). |

---

## 7. Recommended Step-by-Step Scope-Locked Fix Roadmap (Proposal Only)

*(Per audit rules, **no update/roadmap folder or code patch files have been created yet**. After reviewing this report, the recommended clean fix sequence is 4 Scope-Locked phases:)*

1. **Phase 01 — Admin Backend Route Parity, Reset/Rollback Sync & No-Op/Concurrency Hardening** *(Backend Scope Lock: `src/core/apiEngine.ts`, `src/App.Config.ts`, backend tests)*
   - Add `GET /api/admin/config` returning `{ config, chats, profileConfig }` (`private, no-store`) -> fixes `ADMIN-BE-01`.
   - Sync/reset `chats` & `profileConfig` cleanly inside `POST /api/admin/config/reset` and `/rollback` + update `chat.lastMsg` on missed-call rename (`ADMIN-BE-02`, `ADMIN-BE-04`).
   - Skip `pushConfigHistory` & write when `PATCH /api/admin/config` produces zero effective config diff (`ADMIN-BE-03`), validate explicit non-numeric `seed` (`ADMIN-BE-04`), release/avoid holding `mutationQueue` across external `randomuser.me` fetches (`ADMIN-BE-05`), and add reasonable config string length bounds (`ADMIN-BE-06`).
2. **Phase 02 — Admin API Client, Optimistic Conflict Check & Dev/Prod Static Guard** *(`admin/src/api.ts`, `src/core/apiEngine.ts`, `server.ts`, `vite.config.ts`)*
   - Switch `connectAndSync` from `/api/config` & `/api/chats` to `/api/admin/config` (or admin reads), surface `fetchConfigHistory` errors cleanly, clear expired `401`/`403` sessions across all mutations (`ADMIN-UI-06`), add lightweight `baseConfigVersion` / ETag guard for multi-tab saves + return `404` on `/admin/*` when `ENABLE_ADMIN_STATIC=false` in prod Express and on `/admin/assets/*` missing files in Vite dev (`ADMIN-BE-07`, `ADMIN-UI-07`).
3. **Phase 03 — Admin UI State Safety, Validation, LiveData & `1440px` Preview Fidelity** *(`admin/src/App.tsx`, `ConfigSection.tsx`, `JsonInspectorSection.tsx`, `LiveDataSection.tsx`, `LivePreviewPane.tsx`)*
   - Preserve cross-section edits properly (full `draftConfig` diff PATCH or dirty-switch confirmation + `beforeunload` guard) and sync `chats`/`profileConfig` on `PATCH`/`Reset`/`Rollback` (`ADMIN-UI-01`).
   - Add live inline JSON syntax validation + `dirty` tracking in `JsonInspectorSection` (`ADMIN-UI-02`), min/max bounds + draft-mapping guard + enum fallback in `ConfigSection` (`ADMIN-UI-03`), real scaled `1440px` desktop viewport fidelity inside `LivePreviewPane` (`ADMIN-UI-04`), and integer seed validation + empty-chat guard + modified row cues in `LiveDataSection` (`ADMIN-UI-05`).
4. **Phase 04 — Docs, `MEMORY.md` & Regression Test Parity** *(`docs/*`, `project/architecture/server-and-api.md`, `MEMORY.md`, `scripts/adminApp.test.ts`, `src/core/apiEngine.test.ts`)*
   - Resolve `ADOC-01`–`ADOC-05` after Phases 01–03 land, add regression tests covering every new guard, and re-run `npm test && npm run lint && npm run cf:build:all` + live Playwright verification.
