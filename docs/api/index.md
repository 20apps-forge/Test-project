# API Reference Overview

`messenger-clone` is a private full-stack TypeScript application (`"private": true` in `package.json`, `"type": "module"`). Its public developer interfaces are organized around **internal TypeScript modules** (`src/*`, `server.ts`, `functions/api/[[path]].ts`) and the **same-origin `/api/*` HTTP/Edge contract**.

---

## Reference Sections

| Document | Scope |
| :--- | :--- |
| [`modules.md`](./modules.md) | Public TypeScript module map, runtime adapters, React page/runner exports, component namespaces, and `ErrorBoundary`. |
| [`functions.md`](./functions.md) | Verified function & method signatures, required/optional parameters, defaults, return types, failure modes, and live-tested examples. |
| [`types.md`](./types.md) | Authoritative TypeScript `interface` and `type` definitions (`App.Config.ts`, `apiEngine.ts`, `apiClient.ts`, `workspaceStore.ts`, `mockChats.ts`, `profileGenerator.ts`, `globalAsset/index.ts`, routing/UI props). |
| [`http-and-edge-api.md`](./http-and-edge-api.md) | Shared Web Standard `/api/*` routes, payloads, HTTP status codes, `ApiErrorBody` error codes, payload limits, and Edge worker adapter. |

---

## Public vs. Internal Boundary

### Supported Public Interfaces
1. **Global Configuration & Validation (`src/App.Config.ts`)** — `GLOBAL_APP_CONFIG`, ID registries (`ENTRY_PAGE_IDS`, `TRG_PAGE_IDS`, `TRG_ROUTE_IDS`), `resolveGlobalAppConfig`, `validateAppConfigPatch`, type guards.
2. **Backend & Edge API Engine (`src/core/apiEngine.ts`, `server.ts`, `functions/api/[[path]].ts`)** — `createApiEngine`, `createApiApp`, `startServer`, `createPagesApiHandler`, `onRequest`, and the `/api/*` HTTP endpoints.
3. **Browser Typed API Client (`src/core/apiClient.ts`)** — `ApiResult<T>` and the 11 typed request wrappers.
4. **Workspace State Reducer & Keyboard Helper (`src/core/workspaceStore.ts`, `src/core/keyboard.ts`, `src/core/config.ts`)** — `createInitialWorkspaceState`, `workspaceReducer`, `resolveEscapeAction`, `APP_CONFIG`, `INITIAL_WORKSPACE_TASKS`.
5. **Data & USA Girls Profile Engine (`src/data/mockChats.ts`, `src/data/profileGenerator.ts`)** — chat filtering/lookup helpers and deterministic/remote profile transformation functions.
6. **Entry & Target Runners (`src/runner/index.ts`, `src/trgCore/trgRouting.ts`, `src/trgCore/TrgPageRenderer.tsx`)** — `EntryPageRenderer`, `EntryPopup`, `buildEntryPopupConfig`, `TrgPageRenderer`, target/entry resolvers.
7. **Asset Registry & Isolated Components (`src/globalAsset/index.ts`, `src/components/shared/ErrorBoundary.tsx`, page-scoped barrels)** — `getChatsAvatarPool`, `getPageAssets`, `getPageAssetMediaPath`, `resolveWindowsLightBackground`.

### Private Implementation Details (Do Not Import Directly)
- Unexported helpers inside `src/core/apiEngine.ts` (`jsonResponse`, `errorResponse`, `parsePositiveId`, `readJsonBody`, `fetchRandomUserApi`, `MAX_JSON_BODY_BYTES`).
- Unexported helpers inside `src/data/profileGenerator.ts` (`createSeededRng`, `shuffleCopy`, `isSafeHttpsUrl`, `cleanNameToken`, `MISSED_CALL_FROM_REGEX`).
- Unexported helper `requestJson<T>` in `src/core/apiClient.ts`.
- Unexported Express error middleware and `isMainModule` guard in `server.ts`.
- Internal `ErrorBoundaryState` class state and `handleReload` method on `ErrorBoundary`.
