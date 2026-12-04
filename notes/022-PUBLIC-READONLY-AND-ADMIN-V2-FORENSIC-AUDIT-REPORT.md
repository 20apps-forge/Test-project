# 022 — Public Read-Only & Advanced Admin V2 Forensic Audit Report

> **Active Baseline:** [`notes/BASELINE/29_PRE_PUBLIC_READONLY_ADMIN_V2_BASELINE_FREEZE.md`](./BASELINE/29_PRE_PUBLIC_READONLY_ADMIN_V2_BASELINE_FREEZE.md)
> **Audit Scope:** Live-source-code inspection of `src/App.tsx`, `src/core/apiClient.ts`, `src/core/apiEngine.ts`, `src/pages/trg/SupportPage/Page.tsx`, `src/pages/entry/WorkspacePage/`, `admin/`, and `manage/app.js`.

---

## 1. Verified Findings (`PUB-01`–`PUB-06`)

### `PUB-01` (High) — `WorkspacePage` Exposes In-App Admin & Runtime Controls Publicly
- **Files:** `src/App.tsx` (line `56`), `src/pages/entry/WorkspacePage/Page.tsx`, `src/App.Config.ts`
- **Proof (`src/App.tsx:56`):**
```ts
import { WorkspacePage } from './entryPages/WorkspacePage';
```
- **Gap:** Public users can navigate to `?view=workspace` and access runtime health, `App.Config` editing, token input, and task CRUD. All control must live strictly inside `admin/`.

### `PUB-02` (High) — Public `apiClient.ts` Ships Mutating & Admin Token Functions
- **File:** `src/core/apiClient.ts` (lines `18–45`)
- **Proof:**
```ts
export function setApiAuthToken(token: string | null): void { ... }
```
- **Gap:** `apiClient.ts` bundles `updateAppConfig`, `createWorkspaceTask`, `cycleWorkspaceTask`, `deleteWorkspaceTask`, `sendChatMessage`, `toggleChatMute`, `markChatRead`, `applyChatProfiles`, `fetchApiHealth`, and `setApiAuthToken` into the public frontend.

### `PUB-03` (High) — Public `entryPages` & `trgPages` Perform Dynamic DB Writes & User Input
- **File:** `src/pages/trg/SupportPage/Page.tsx` (lines `34–41`, `75–100`)
- **Proof:**
```ts
  onSubmitTicket: (
    title: string,
    linkedChatId?: number,
    details?: string
  ) => Promise<boolean> | boolean | void;
```
- **Gap:** Public `ChatsPage`, `InstagramEntryPage`, and `SupportPage` submit messages, mute/read states, and support tickets to the backend DB. Public pages must only read `config` & `chats` and render as pure static-like pages with zero DB writes or `onOpenWorkspace` links.

### `PUB-04` (High) — Mutating Routes Are Exposed Outside `/api/admin/*` and `/api/health` Leaks Internals
- **File:** `src/core/apiEngine.ts` (lines `543–567`, `1111–1122`)
- **Proof:**
```ts
    if (pathname === '/api/config') {
      if (method === 'GET') {
        return respondJson({ config: appConfig });
      }
      if (method === 'PATCH') { ... }
```
- **Gap:** `PATCH /api/config`, `POST /api/chats/profiles`, `POST /api/chats/:id/messages`, `PATCH /api/chats/:id/{read,mute}`, and `/api/workspace/tasks` mutations should be admin-only under `/api/admin/*`, and public `GET /api/health` should return minimal `{ ok }` without exposing `storageMode` or `runtime`.

### `PUB-05` (Medium) — `admin/` Lacks Live Split Preview, Sidebar Search & Config Rollback History
- **Files:** `admin/index.html`, `admin/styles.css`, `admin/app.js`
- **Gap:** Adding a Desktop (`1440px`) / Mobile (`390px`) Live Preview iframe, page search filter, and 1-click config rollback snapshots will make `admin/` significantly more productive.

### `PUB-06` (Medium) — Public `GET /api/config` Lacks `ETag` Caching & `manage/app.js` Locks `workspace-control`
- **Files:** `src/core/apiEngine.ts`, `manage/app.js`
- **Gap:** Adding `ETag` + `Cache-Control: public, max-age=60, stale-while-revalidate=300` on public `GET /api/config` gives static-site speed, and `PROTECTED_CORE_PAGE_IDS` in `manage/app.js` should be cleared once `WorkspacePage` is removed.
