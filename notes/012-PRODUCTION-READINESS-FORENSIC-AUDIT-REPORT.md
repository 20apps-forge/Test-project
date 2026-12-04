# Production Readiness Forensic Audit Report (Post-Baseline 15)

> **Audit Scope:** Fresh, source-code-only forensic audit of [`ha4k/Test-project`](https://dev.vib.tools/ha4k/Test-project/src/branch/main) (`main` branch).
> **Evidence Standard:** Every finding, real feature, and demo-only control is verified directly from source code with exact file paths, line numbers, and verbatim code blocks.
> **Constraint:** Per user instruction, this file is **strictly an audit report only** — no implementation or deployment plan is included yet.

---

## 1. Real & Working Features (Source-Verified)

| Domain | Verified Capability | Exact Source Proof |
| :--- | :--- | :--- |
| **Dual Runtime API** | Express Node (`server.ts`) + Cloudflare Pages Functions (`functions/api/[[path]].ts`) sharing `createApiEngine` | [`server.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/server.ts) (L40–75), [`functions/api/[[path]].ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/functions/api/%5B%5Bpath%5D%5D.ts) (L15–95), [`src/core/apiEngine.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/apiEngine.ts) (L442–1009) |
| **Multi-DB Persistence (`db0` + KV)** | `node:sqlite`, `pg.Pool`, `@neondatabase/serverless`, Cloudflare `D1` (`d1.batch`), Cloudflare `KV`, and memory fallback; non-transactional `pg.Pool` reads isolated from `txClient` | [`src/core/db/sqlStateStore.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/db/sqlStateStore.ts) (L780–830), [`src/core/db/nodeDbAdapter.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/db/nodeDbAdapter.ts) (L150–250), [`functions/api/edgeDbAdapter.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/functions/api/edgeDbAdapter.ts) (L150–256) |
| **Runtime Config & Security** | `GET`/`PATCH /api/config` (`apiTimeoutMs` `500..60000` ms), Bearer auth, per-IP mutating rate limit (`429`), `REQUIRE_AUTH_FOR_READS` & `FORCE_SYNC_ON_READ` env wiring | [`src/App.Config.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/App.Config.ts) (L458–465, L681–695), [`src/core/apiEngine.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/apiEngine.ts) (L976–1001) |
| **Chats, Profiles & Tasks** | List/filter chats, mark read, toggle mute, send/merge threads (`MERGE_CHAT_THREAD`), USA Girls profiles (`randomuser.me` + 10,000-name fallback + 12 avatars), `/api/workspace/tasks` CRUD | [`src/core/workspaceStore.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/workspaceStore.ts) (L230–246), [`src/App.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/App.tsx) (L418–434) |
| **Page Packages & Standalone `/manage/`** | Self-contained `src/pages/{entry,trg}/<Page>/` + `scripts/sync-pages.ts` codegen; standalone Cloudflare-ready `/manage/` ZIP editor, frozen `manage/schema/`, and A–Z `manage/docs/` | [`scripts/sync-pages.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/scripts/sync-pages.ts) (L1–185), [`manage/wrangler.toml`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/wrangler.toml), [`manage/agent-index.json`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/agent-index.json) |
| **UI & Accessibility** | Dynamic `notificationsCount` `aria-label` in `TopNav.tsx` and `http:`/`https:` validated clickable links in `ChatInfoPanel.tsx` | [`TopNav.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/components/entryPages/ChatsPage/layout/TopNav.tsx) (L124–136), [`ChatInfoPanel.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx) (L70–102) |

---

## 2. Demo-Only Features (`DEMO-01`–`DEMO-05`, Labeled `(Demo)`)

1. **`DEMO-01` — Voice/Video Call Buttons:** `ChatArea.tsx` (L144, L154) & `InstagramEntryPage/Page.tsx` (L320, L329) append simulated call text instead of WebRTC.
2. **`DEMO-02` — Composer Media/Sticker/GIF/Emoji:** `ChatComposer.tsx` (L50, L67, L84, L100, L123) & `InstagramEntryPage/Page.tsx` (L413) insert text placeholders instead of binary uploads.
3. **`DEMO-03` — `TopNav` Center Tabs:** `TopNav.tsx` (L85) switches active visual tab state only (`Video`, `Friends`, `Marketplace`, `Gaming`).
4. **`DEMO-04` — `WindowsLightPage` Mockup:** `src/pages/trg/windowsLight/Page.tsx` renders static Lorem-Ipsum UI paired with real workspace decision logging.
5. **`DEMO-05` — `SupportPage` Static Help Cards:** `src/trgCore/trgRouting.ts` (L42–119) & `SupportPage/Page.tsx` (L174–189) show static topic cards alongside live `/api/workspace/tasks` ticket creation.

---

## 3. Verified Production Bugs, Mismatches & Gaps (`P-01`–`P-04`)

### `P-01` (High — Production Auth Lockout): `setApiAuthToken()` Is Never Wired in Frontend UI
- **Files:** [`src/core/apiClient.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/apiClient.ts) (L21, L38–57), [`src/App.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/App.tsx) (L16–34), [`src/core/apiEngine.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/apiEngine.ts) (L977–988)
- **Proof (`src/core/apiClient.ts` L38–45 & `src/App.tsx` L16–34):**
```ts
export function setApiAuthToken(token: string | null): void {
  const trimmed = typeof token === 'string' ? token.trim() : '';
  activeAuthToken = trimmed || null;
}
```
```ts
import {
  ApiHealthInfo,
  applyChatProfiles,
  createWorkspaceTask,
  cycleWorkspaceTask,
  deleteWorkspaceTask,
  fetchApiHealth,
  fetchAppConfig,
  fetchChatMessages,
  fetchChats,
  fetchWorkspaceTasks,
  markChatRead,
  sendChatMessage,
  setApiClientTimeoutMs,
  toggleChatMute,
  updateAppConfig,
  updateWorkspaceTask,
  WorkspaceTaskUpdatePatch,
} from './core/apiClient';
```
- **Impact:** `apiClient.ts` defines `setApiAuthToken`, but `src/App.tsx` and `WorkspacePage` never import or call it. If `API_AUTH_TOKEN` is enabled on Express or Cloudflare Pages, every UI write (`POST`/`PATCH`/`DELETE`) fails with `401 UNAUTHORIZED`.

---

### `P-02` (Medium-High — `/manage/` Validation & Codegen Parity): `manage/app.js` Diverges from `pageManifest.ts` & `sync-pages.ts`
- **Files:** [`manage/app.js`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/app.js) (L95–158), [`src/core/pageManifest.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/pageManifest.ts) (L220–286), [`scripts/sync-pages.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/scripts/sync-pages.ts) (L25, L60–90)
- **Proof (`manage/app.js` L95–105 & L125):**
```js
function validateManifestObject(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return 'Manifest must be a JSON object.';
  if (m.schemaVersion !== 1) return 'schemaVersion must be 1.';
  if (typeof m.pageId !== 'string' || !/^[a-z0-9-]+$/i.test(m.pageId)) return 'Invalid pageId.';
  if (m.group !== 'entry' && m.group !== 'trg') return 'group must be "entry" or "trg".';
  if (typeof m.folderName !== 'string' || !m.folderName.trim()) return 'folderName required.';
  if (!Array.isArray(m.routeIds) || m.routeIds.length === 0) return 'routeIds must be non-empty array.';
  if (!m.meta || typeof m.meta.title !== 'string') return 'meta.title required.';
  if (!m.config || typeof m.config !== 'object') return 'config object required.';
  return null;
}
```
```js
  manifests.sort((a, b) => a.pageId.localeCompare(b.pageId));
```
- **Impact:** `/manage/` does not validate `assets.{photos,videos,audio}` maps, `meta.label`/`meta.description`, `routeIds` slug regex, `group === match[1]` / `folderName === match[2]` path parity, or duplicate `routeIds`, and sorts by `pageId` instead of `folderName` (`scripts/sync-pages.ts` L25).

---

### `P-03` (Medium — CLI Script Name Mismatch in Docs & `manage/`): `typecheck` & `sync:pages` vs `package.json`
- **Files:** [`package.json`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/package.json) (L10–20), [`manage/agent-index.json`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/agent-index.json) (L51–56), [`manage/AGENTS.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/AGENTS.md), `manage/docs/02`–`05`
- **Proof (`package.json` L10–20):**
```json
    "pages:sync": "tsx scripts/sync-pages.ts",
    ...
    "lint:app": "tsc --noEmit",
    "lint:functions": "tsc -p functions/tsconfig.json --noEmit",
    "lint": "npm run lint:app && npm run lint:functions",
```
- **Impact:** `manage/AGENTS.md`, `manage/agent-index.json`, and `manage/docs/` tell developers and AI agents to run `npm run sync:pages` and `npm run typecheck`, which fail with `Missing script` because `package.json` uses `npm run pages:sync` and `npm run lint`.

---

### `P-04` (Low-Medium — Multi-Worker Node Read Consistency): `server.ts` Leaves `forceSyncOnRead` Unset by Default
- **Files:** [`server.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/server.ts) (L58–59), [`functions/api/[[path]].ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/functions/api/%5B%5Bpath%5D%5D.ts) (L78–81)
- **Proof (`server.ts` L58–59):**
```ts
    forceSyncOnRead:
      options.forceSyncOnRead ?? parseOptionalBool(env.FORCE_SYNC_ON_READ),
```
- **Impact:** Unlike Cloudflare Pages Functions (which defaults `forceSyncOnRead: true` when persistent storage is bound), Express Node leaves `forceSyncOnRead` `undefined` unless `FORCE_SYNC_ON_READ=true` is set, risking stale reads if multiple Node processes share PostgreSQL/Neon.

---

## 4. Recommended Phase Count (Audit Recommendation Only)

Resolving these `4` verified findings (`P-01`–`P-04`) cleanly is best structured into **`2` Scope-Locked Phases** (no plan created until you approve):
1. **Phase 01 — Auth Token UI Wiring & Multi-Worker Node Read Sync (`P-01`, `P-04`):** Add `setApiAuthToken` UI/storage wiring in `WorkspacePage` + `src/App.tsx` and smart `forceSyncOnRead` defaulting for external DBs (`postgresql`/`neon`) in `server.ts`.
2. **Phase 02 — `/manage/` Validator Parity & `package.json` Script Alignment (`P-02`, `P-03`):** Align `manage/app.js` validation/sorting/duplicate checks with `pageManifest.ts` & `sync-pages.ts`, and unify `pages:sync`/`lint` script names across `manage/agent-index.json`, `manage/AGENTS.md`, `manage/docs/`, and `package.json` aliases.
