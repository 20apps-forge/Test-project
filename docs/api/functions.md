# Functions & Methods Reference

All exported runtime, SDK, reducer, generator, and routing functions verified directly from source.

---

## 1. Backend & Edge Runtime Factories

### `createApiEngine(options?: CreateApiEngineOptions): ApiEngine`
- **Module:** `src/core/apiEngine.ts`
- **Purpose:** Creates an isolated, stateful Web Standard `Request -> Promise<Response>` API engine usable in Node.js, Cloudflare Workers, and unit tests.
- **Parameters:**
  - `options.fetchRandomUsers?: (count: number) => Promise<unknown>` — Optional upstream override (defaults to `https://randomuser.me/api/?results=...&gender=female&nat=us&inc=name,picture` with `AbortController` timeout).
  - `options.randomUserTimeoutMs?: number` — Overrides `appConfig.profiles.apiTimeoutMs` (`3000` default).
  - `options.initialAppConfig?: PartialGlobalAppConfig` — Merged onto `GLOBAL_APP_CONFIG` via `resolveGlobalAppConfig()` at boot.
  - `options.runtimeLabel?: string` — Returned in `GET /api/health` (`'web-standard'` default; `'express-node'` in `server.ts`; `'cloudflare-pages-functions'` in `functions/api/[[path]].ts`).
- **Returns:** `{ handleRequest: (request: Request) => Promise<Response> }`. Never rejects; internal errors map to HTTP `500 INTERNAL_ERROR`.

### `createApiApp(options?: CreateApiAppOptions): express.Express` & `startServer(port?: number): Promise<http.Server>`
- **Module:** `server.ts`
- **Purpose:** Node.js Express adapter wrapping `createApiEngine` on `/api/*` with `express.raw({ type: () => true, limit: '100kb' })`.
- **`startServer(port)`:** Defaults `port` to `Number(process.env.PORT) || 3000`. Mounts `vite.middlewares` when `NODE_ENV !== 'production'`, or serves `/assets` (`maxAge: '365d', immutable: true`), `dist/` (`maxAge: '1h'`), and SPA wildcard fallback (`* -> dist/index.html` with `Cache-Control: no-store`) when `NODE_ENV === 'production'`. Binds `'0.0.0.0'` and drains DB pools on `SIGINT`/`SIGTERM`.
- **Errors:** Returns `413 PAYLOAD_TOO_LARGE` (`entity.too.large`) or `500 INTERNAL_ERROR`.

### `createPagesApiHandler(options?: CreateApiEngineOptions): PagesFunction<CloudflarePagesEnv>` & `onRequest`
- **Module:** `functions/api/[[path]].ts`
- **Purpose:** Bridges Cloudflare Pages `EventContext` (`context.request`) directly to `createApiEngine({ runtimeLabel: 'cloudflare-pages-functions', ...options })`.
- **`onRequest`:** Pre-instantiated default `PagesFunction` exported for Cloudflare Pages deployment.

---

## 2. Configuration & Validation (`src/App.Config.ts`)

### `isProviderEntryPageId(value: unknown): value is ProviderEntryPageId`
- Checks whether `value` is a string in `PROVIDER_ENTRY_PAGE_IDS` (`'facebook-messenger' | 'instagram-direct'`).

### `isTrgRouteId(value: unknown): value is TrgRouteId`
- Checks whether `value` is a string in `TRG_ROUTE_IDS` (`'support-help' | 'support-privacy' | 'support-account' | 'windows-light'`).

### `isAppConfigView(value: unknown): value is AppConfigView`
- Checks whether `value` is `'chats' | 'workspace' | 'support'`.

### `resolveGlobalAppConfig(override?: PartialGlobalAppConfig | null, base: GlobalAppConfig = GLOBAL_APP_CONFIG): GlobalAppConfig`
- **Purpose:** Deep-clones `base` and merges only valid, in-range fields from `override`. Unknown or out-of-range fields silently fall back to `base`.
- **Validation Rules Enforced:**
  - `site.appName`: non-empty trimmed string.
  - `site.defaultChatId`: positive safe integer (`> 0`).
  - `routing.autoTrgRoutingDelayMs` & `popup.autoShowDelayMs`: finite number in `0..120000` (truncated via `Math.trunc`).
  - `routing.triggerTargetMap`: trimmed non-empty trigger keys excluding `'__proto__' | 'constructor' | 'prototype'` mapped to valid `TrgRouteId`.
  - `popup.continueLabel`: non-empty trimmed string.
  - `profiles.apiTimeoutMs`: finite number in `500..60000` (truncated via `Math.trunc`).

### `validateAppConfigPatch(input: unknown): AppConfigValidationResult`
- **Purpose:** Strict validator for external/HTTP patches (`PATCH /api/config`). Rejects non-objects, unknown top-level sections outside `site | routing | popup | profiles | pages`, prototype-pollution map keys, invalid page/view IDs, or out-of-range numeric bounds with `{ ok: false, error: string }`.

---

## 3. Typed Client SDK (`src/core/apiClient.ts`)

All HTTP client functions use `requestJson<T>` with a configurable `AbortController` timeout (`8000ms` default, synced via `setApiClientTimeoutMs()`) and optional `Authorization: Bearer` header (`setApiAuthToken()`), and **never throw**. On failure they resolve `{ ok: false, error, code }` (`TIMEOUT`, `NETWORK_ERROR`, `EMPTY_RESPONSE`, `HTTP_ERROR`, or server `ApiErrorBody.code`).

| Function Signature | HTTP Request | `data` Type on `{ ok: true, data }` |
| :--- | :--- | :--- |
| `fetchApiHealth()` | `GET /api/health` | `ApiHealthInfo` |
| `fetchAppConfig()` | `GET /api/config` | `{ config: GlobalAppConfig }` |
| `updateAppConfig(patch: PartialGlobalAppConfig)` | `PATCH /api/config` | `{ config: GlobalAppConfig }` |
| `fetchChats()` | `GET /api/chats` | `{ chats: ChatItem[]; threadsByChatId: Record<number, ThreadItem[]>; profileConfig?: ProfileConfig }` |
| `applyChatProfiles(input: { mode: ProfileMode; scope: ProfileScope; seed?: number })` | `POST /api/chats/profiles` | `{ chats: ChatItem[]; profileConfig: ProfileConfig }` |
| `fetchChatMessages(chatId: number)` | `GET /api/chats/${chatId}/messages` | `{ chatId: number; items: ThreadItem[] }` |
| `sendChatMessage(chatId: number, text: string)` | `POST /api/chats/${chatId}/messages` | `{ item: ThreadItem; chat: ChatItem }` |
| `markChatRead(chatId: number)` | `PATCH /api/chats/${chatId}/read` | `{ chat: ChatItem }` |
| `toggleChatMute(chatId: number)` | `PATCH /api/chats/${chatId}/mute` | `{ chat: ChatItem }` |
| `fetchWorkspaceTasks()` | `GET /api/workspace/tasks` | `{ tasks: WorkspaceTask[] }` |
| `createWorkspaceTask(title: string, linkedChatId?: number, details?: string)` | `POST /api/workspace/tasks` | `{ task: WorkspaceTask }` |
| `cycleWorkspaceTask(taskId: number)` | `PATCH /api/workspace/tasks/${taskId}` | `{ task: WorkspaceTask }` |
| `updateWorkspaceTask(taskId: number, patch: WorkspaceTaskUpdatePatch)` | `PATCH /api/workspace/tasks/${taskId}` | `{ task: WorkspaceTask }` |
| `deleteWorkspaceTask(taskId: number)` | `DELETE /api/workspace/tasks/${taskId}` | `{ deletedId: number; tasks: WorkspaceTask[] }` |

---

## 4. State Reducer & Keyboard (`src/core/workspaceStore.ts`, `src/core/keyboard.ts`)

### `createInitialWorkspaceState(): WorkspaceState`
- Returns the baseline state hydrated from `APP_CONFIG`, `CHAT_LIST`, `THREAD_ITEMS_BY_CHAT_ID`, `INITIAL_WORKSPACE_TASKS`, `ACTIVE_ENTRY_PAGE_ID`, `ACTIVE_TRG_PAGE_ID`, and `createDefaultProfileConfig()`.

### `workspaceReducer(state: WorkspaceState, action: WorkspaceAction): WorkspaceState`
- Pure reducer handling 30 discriminated action types (`SET_VIEW`, `SET_TOP_TAB`, `SET_ENTRY_PAGE`, `SET_TRG_PAGE`, `OPEN_ENTRY_POPUP`, `CLOSE_ENTRY_POPUP`, `CONTINUE_FROM_POPUP`, `SELECT_CHAT`, `SET_MOBILE_THREAD`, `SET_SEARCH_QUERY`, `SET_FILTER`, `RESET_FILTERS`, `SET_MESSAGE_DRAFT`, `SET_CHATS`, `UPDATE_CHAT`, `SET_THREADS`, `MERGE_CHAT_THREAD`, `APPEND_THREAD_ITEM`, `TOGGLE_MUTE_CHAT`, `TOGGLE_ACCORDION`, `TOGGLE_IN_CHAT_SEARCH`, `SET_IN_CHAT_SEARCH_QUERY`, `SET_ERROR_BANNER`, `SET_TASKS`, `UPDATE_TASK`, `DELETE_TASK`, `ADD_TASK`, `CYCLE_TASK_STATUS`, `SET_PROFILE_CONFIG`, `HANDLE_ESCAPE`).

### `resolveEscapeAction(params: { searchQuery: string; activeView: AppView }): EscapeResult`
- Returns `'clear-search'` if `searchQuery.trim().length > 0`; else `'return-chats'` if `activeView === 'workspace' || activeView === 'support'`; else `'none'`. Note: `workspaceReducer` `'HANDLE_ESCAPE'` additionally closes `entryPopup.isOpen` first before calling `resolveEscapeAction`.

---

## 5. Chats & Profile Generator (`src/data/mockChats.ts`, `src/data/profileGenerator.ts`)

### Chat Selectors (`src/data/mockChats.ts`)
- `filterChats(chats: ChatItem[], query: string, filter: ChatFilter): ChatItem[]` — Case-insensitive substring match against `chat.name` combined with `activeFilter` (`'All' | 'Unread' | 'Groups' | 'Communities'`).
- `getActiveChat(chats: readonly ChatItem[], activeChatId: number): ChatItem | null` — Returns matching chat or `chats[0] ?? null`.
- `getThreadItems(chatId: number | undefined, threadsByChatId: Record<number, ThreadItem[]>): ThreadItem[]` — Returns `threadsByChatId[chatId] ?? []`.

### USA Girls Profile Engine (`src/data/profileGenerator.ts`)
- `createDefaultProfileConfig(): ProfileConfig` — Returns `{ mode: 'default', scope: 'direct', sourceUsed: 'baseline-default', seed: 1, updatedAt: '' }`.
- `normalizeSeed(seed?: number): number` — Normalizes any finite number into `1..2147483646` (zero maps to `1`; missing/non-finite defaults to timestamp modulo `2147483647`).
- `generateUsaGirlIdentities(count: number, seed?: number, avatarPool = CHATS_LOCAL_AVATAR_POOL): GeneratedProfileIdentity[]` — Uses Mulberry32 PRNG over `100` first names × `100` last names (`0..1000` max count) paired round-robin with shuffled local avatar paths.
- `parseRandomUserResults(payload: unknown, avatarPool = CHATS_LOCAL_AVATAR_POOL, seed?: number): GeneratedProfileIdentity[]` — Validates `payload.results`, cleans names, enforces `https:` picture URLs (`medium` then `large`), deduplicates names, and attaches local `fallbackAvatar`.
- `mergeIdentitiesWithBuiltinFallback(remoteIdentities, neededCount, seed?, avatarPool?): GeneratedProfileIdentity[]` — Pads short remote arrays up to `neededCount` using unique built-in identities.
- `shouldTransformChat(chat: ChatItem, scope: ProfileScope): boolean` — Returns `true` when `scope === 'all'` or `(chat.chatCategory ?? 'direct') === 'direct'`.
- `applyProfilesToChats(chats, identities, scope = 'direct', baselineChats = CHAT_LIST): ChatItem[]` — Applies identities to in-scope chats (also rewriting `"You missed a call from ..."` previews) and restores baseline profiles for out-of-scope chats (`'all' -> 'direct'` switch).
- `restoreDefaultChatProfiles(currentChats, baselineChats = CHAT_LIST): ChatItem[]` — Restores original `CHAT_LIST` names/avatars while keeping user-sent non-missed-call `lastMsg` previews.

---

## 6. Routing, Assets & Target Helpers

- **`src/runner/entryRouting.tsx`:** `resolveEntryPageId(requestedId?, fallbackId = ACTIVE_ENTRY_PAGE_ID)`, `getEntryPageMeta(entryPageId?, fallbackId = ACTIVE_ENTRY_PAGE_ID)`.
- **`src/runner/entryPopup.tsx`:** `buildEntryPopupConfig({ entryPageId, sourceTrigger?, requestedTrgPageId?, popupConfig?, routingConfig? })`.
- **`src/trgCore/trgRouting.ts`:** `buildTargetRegistry(manifests)`, `mergeInstalledTargetManifests(registry, manifests)`, `resolveTargetPage(requestedId?, fallbackId = ACTIVE_TRG_PAGE_ID)`, `resolveTargetByTrigger(sourceTrigger?, routingConfig = GLOBAL_APP_CONFIG.routing)`.
- **`src/globalAsset/index.ts`:** `getChatsAvatarPool()`, overloaded `getPageAssets(scope, pageName)`, `getPageAssetMediaPath(scope, pageName, mediaType, fileName?)`.
- **`src/components/trgpages/SupportPage/trgPopup.tsx`:** `resolveSupportTrgPopup(popupId?: SupportTrgPopupId)`.
- **`src/components/trgpages/windowsLight/backgroundResolver.ts`:** `resolveWindowsLightBackground(localBgCandidates = {}, fallbackUrl = WINDOWS_LIGHT_FALLBACK_BG_URL)` — selects matching `/bg.<ext>` ordered by `SUPPORTED_BG_EXTENSIONS` priority or returns `{ src: fallbackUrl, source: 'remote-fallback' }`.
- **`src/components/entryPages/{ChatsPage,InstagramEntryPage}/ui/Avatar.tsx`:** `getAvatarInitials(name: string)`.

---

## 7. Verified Integration Example (Executed with `npx --yes tsx`)

```ts
import { createApiEngine } from './src/core/apiEngine';
import { validateAppConfigPatch, resolveGlobalAppConfig } from './src/App.Config';
import { workspaceReducer, createInitialWorkspaceState } from './src/core/workspaceStore';

const engine = createApiEngine({
  runtimeLabel: 'docs-verification',
  fetchRandomUsers: async () => ({
    results: [
      {
        name: { first: 'Ava', last: 'Brooks' },
        picture: { medium: 'https://randomuser.me/api/portraits/med/women/1.jpg' },
      },
    ],
  }),
});

const patchCheck = validateAppConfigPatch({
  routing: { activeEntryPageId: 'instagram-direct', activeTrgPageId: 'support-privacy' },
});
if (patchCheck.ok) {
  const merged = resolveGlobalAppConfig(patchCheck.patch);
  const next = workspaceReducer(createInitialWorkspaceState(), {
    type: 'CONTINUE_FROM_POPUP',
    trgPageId: 'windows-light',
  });
  console.log(merged.routing.activeEntryPageId, next.activeView, next.activeTrgPageId);
}
```
