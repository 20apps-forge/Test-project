# `006` — Exact Code Patch Specification (`Baseline 15`)

---

## Phase 01 Patches (`P-01`, `P-04`)

### Patch `P1-01` (`P-01`): Hydrate `setApiAuthToken` in `src/App.tsx`
- **File:** `src/App.tsx` (imports L16–34 + mount `useEffect`)
- **Spec:** Import `setApiAuthToken` from `'./core/apiClient'`; on mount (before initial `Promise.all` fetches if possible, or synchronously at module/effect init), read `window.sessionStorage.getItem('messenger_api_auth_token')` inside `try/catch` and call `setApiAuthToken(saved)`.

### Patch `P1-02` (`P-01`): API Auth Token Input in `src/pages/entry/WorkspacePage/Page.tsx`
- **File:** `src/pages/entry/WorkspacePage/Page.tsx` (Runtime Config card around L533–570)
- **Spec:** Import `getApiAuthToken` and `setApiAuthToken` from `'../../../core/apiClient'`. Add a masked password input (`id="config-api-auth-token"`) + `Apply` / `Clear` buttons that update `setApiAuthToken` and `sessionStorage` (`'messenger_api_auth_token'`) so protected production deployments (`API_AUTH_TOKEN`) work from the browser UI.

### Patch `P1-03` (`P-04`): Default `forceSyncOnRead` for External DBs in `server.ts`
- **File:** `server.ts` (L58–59)
- **Before:**
```ts
    forceSyncOnRead:
      options.forceSyncOnRead ?? parseOptionalBool(env.FORCE_SYNC_ON_READ),
```
- **After:**
```ts
    forceSyncOnRead:
      options.forceSyncOnRead ??
      parseOptionalBool(env.FORCE_SYNC_ON_READ) ??
      (resolvedDb &&
      (resolvedDb.driver === 'postgresql' || resolvedDb.driver === 'neon')
        ? true
        : undefined),
```

---

## Phase 02 Patches (`P-02`, `P-03`)

### Patch `P2-01` (`P-02`): `/manage/app.js` Validator & Codegen Parity
- **File:** `manage/app.js` (L95–158, L515–525)
- **Spec:**
  1. Expand `validateManifestObject(m)` to verify `meta.label` & `meta.description` non-empty strings, `routeIds` items matching `/^[a-z0-9][a-z0-9-]*$/i`, and `assets.{photos,videos,audio}` string-to-string maps.
  2. In `parseManifestsFromSessionFiles()`, enforce `parsed.group === match[1]` and `parsed.folderName === match[2]` and sort `session.manifests` by `a.folderName.localeCompare(b.folderName)` (matching `scripts/sync-pages.ts`).
  3. In `regenerateCodegenFiles()` and `installPageEntries()`, reject duplicate `routeIds` across manifests.

### Patch `P2-02` (`P-03`): Script Aliases & Docs Consistency
- **Files:** `package.json`, `manage/agent-index.json`, `manage/AGENTS.md`, `manage/docs/{02,03,05}`
- **Spec:** Add `"sync:pages": "npm run pages:sync"` and `"typecheck": "npm run lint"` aliases to `package.json`, and reference canonical `npm run pages:sync` / `npm run lint` consistently in `manage/`.
