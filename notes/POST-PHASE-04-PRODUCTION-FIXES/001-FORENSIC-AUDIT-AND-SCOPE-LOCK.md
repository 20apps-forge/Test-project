# `001` — Forensic Audit & Exact Scope Lock (`Baseline 13`)

> **Matched Baseline:** [`notes/BASELINE/13_POST_PHASE_04_VERIFIED_BASELINE_FREEZE.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/notes/BASELINE/13_POST_PHASE_04_VERIFIED_BASELINE_FREEZE.md)
> **Source Audit:** [`notes/011-POST-PHASE-04-FORENSIC-AUDIT-REPORT.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/notes/011-POST-PHASE-04-FORENSIC-AUDIT-REPORT.md)

---

## 1. Verified Bug Inventory (`F-01`–`F-09`)

| ID | Severity | File(s) & Lines | Summary | Assigned Phase |
| :--- | :--- | :--- | :--- | :--- |
| **`F-01`** | Critical | `server.ts` (L41–57), `functions/api/[[path]].ts` (L15–23, L43–65), `.env.example`, `wrangler.toml` | `REQUIRE_AUTH_FOR_READS` & `FORCE_SYNC_ON_READ` never wired to `createApiEngine` | **Phase 01** |
| **`F-02`** | Critical | `src/runner/entryRouting.tsx` (L13, L87–90) | `INSTAGRAM_ENTRY_PAGE_ID` used in type without import | **Phase 01** |
| **`F-03`** | High | `src/pages/entry/WorkspacePage/Page.tsx` (L225–235), `src/core/apiClient.ts` (L28), `src/App.Config.ts` (L458–465, L686) | `apiTimeoutMs` upper bound `60000` vs `15000` causes `400 INVALID_APP_CONFIG` | **Phase 01** |
| **`F-04`** | Medium-High | `src/App.tsx` (L418–436) | `handleSelectChat` spreads stale `state.threadsByChatId` after `await` | **Phase 02** |
| **`F-05`** | Medium-High | `manage/app.js` (L261–276, L322–358) | Array config flattened as `'object'` & saved as string; duplicate blur/Enter risk | **Phase 02** |
| **`F-07`** | Medium | `src/core/db/nodeDbAdapter.ts` (L153, L178–186, L274), `functions/api/edgeDbAdapter.ts` (L155) | Shared connector `txClient`/`inTransaction` can affect concurrent reads | **Phase 02** |
| **`F-06`** | Medium | `src/components/entryPages/ChatsPage/layout/TopNav.tsx` (L124–131) | Static `aria-label={config.notificationsLabel}` ignores dynamic `notificationsCount` | **Phase 03** |
| **`F-08`** | Low-Medium | `src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx` (L67–80) | Shared URLs rendered as `<span>` instead of safe clickable `<a>` | **Phase 03** |
| **`F-09`** | Low | `README.md` (L78–82) | Architecture table omits `src/pages/` & `manage/` | **Phase 03** |

---

## 2. Exact Scope Lock Per Phase

### Phase 01 Scope Lock (Critical Runtime, TypeScript & Config Alignment)
- **Allowed Files:**
  - `server.ts`
  - `functions/api/[[path]].ts`
  - `.env.example`
  - `wrangler.toml`
  - `src/runner/entryRouting.tsx`
  - `src/App.Config.ts`
- **Strictly Forbidden Outside Scope:** No changes to React UI components, CSS, `manage/`, DB adapters, `DEMO-01`–`DEMO-05`, or `README.md`.

### Phase 02 Scope Lock (State Concurrency, DB Read Isolation & `/manage/` Hardening)
- **Allowed Files:**
  - `src/App.tsx` (and `src/core/workspaceStore.ts` only if adding a targeted `MERGE_CHAT_THREAD` action)
  - `src/core/db/nodeDbAdapter.ts`
  - `functions/api/edgeDbAdapter.ts`
  - `manage/app.js`
- **Strictly Forbidden Outside Scope:** No changes to `server.ts`, `[[path]].ts`, `App.Config.ts`, page layouts, or `README.md`.

### Phase 03 Scope Lock (UI Polish, Accessibility & Docs Parity)
- **Allowed Files:**
  - `src/components/entryPages/ChatsPage/layout/TopNav.tsx`
  - `src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx`
  - `README.md`
- **Strictly Forbidden Outside Scope:** No changes to backend APIs, DB adapters, `App.Config.ts`, or `DEMO-01`–`DEMO-05` behavior.
